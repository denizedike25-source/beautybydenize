/*
 * Beauty by Denize — tiny page runtime.
 * Renders the page templates (<template id="dc-page">) and shared components
 * (<template id="dc-Header">, <template id="dc-Footer">) with their logic classes.
 * Supports: {{ path }} holes, data-for / data-if templates, data-import components,
 * on* event attributes, setState with DOM morphing (inputs, focus and videos survive).
 */
(function () {
  'use strict';

  var PAGES = window.DC_PAGES || {};
  var BLOBS = window.DC_BLOBS || {};
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  var WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  var uid = 0;

  function DCLogic(props) {
    this.props = props || {};
    this.state = {};
  }
  DCLogic.prototype.setState = function (patch) {
    var p = typeof patch === 'function' ? patch(this.state, this.props) : patch;
    this.state = Object.assign({}, this.state, p);
    if (this.__mount) this.__mount.schedule();
  };
  DCLogic.prototype.forceUpdate = function () {
    if (this.__mount) this.__mount.schedule();
  };
  window.DCLogic = DCLogic;

  function lookup(path, scopes) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var parts = path.split('.');
    var head = parts[0];
    var v;
    for (var i = scopes.length - 1; i >= 0; i--) {
      if (scopes[i] && Object.prototype.hasOwnProperty.call(scopes[i], head)) { v = scopes[i][head]; break; }
    }
    for (var j = 1; j < parts.length && v != null; j++) v = v[parts[j]];
    return v;
  }

  function interp(str, scopes) {
    return str.replace(HOLE, function (_, p) {
      var v = lookup(p, scopes);
      return v == null ? '' : String(v);
    });
  }

  function mapUrl(name, val) {
    if (typeof val !== 'string') return val;
    if (name === 'href') {
      var m = val.match(/^(?:\/)?([A-Za-z0-9_]+)\.dc\.html(#.*)?$/);
      if (m) return (PAGES[m[1]] || (m[1].toLowerCase() + '.html')) + (m[2] || '');
    }
    if ((name === 'src' || name === 'href' || name === 'poster') && val.indexOf('/_blob/') === 0) {
      var id = val.slice(7);
      val = BLOBS[id] || val;
    }
    // Denizes nomainītās bildes un video (admin panelis → „Vietnes bildes”)
    if ((name === 'src' || name === 'poster') && window.DC_MEDIA) {
      var key = val.replace(/^\//, '').split('#')[0];
      if (window.DC_MEDIA[key]) return window.DC_MEDIA[key] + (val.indexOf('#') > 0 ? val.slice(val.indexOf('#')) : '');
    }
    return val;
  }

  function eventName(attr, el) {
    var ev = attr.slice(2).toLowerCase();
    if (ev === 'change') {
      var t = (el.getAttribute('type') || '').toLowerCase();
      if ((el.localName === 'input' && ['checkbox', 'radio', 'date', 'file'].indexOf(t) < 0) || el.localName === 'textarea') return 'input';
    }
    return ev;
  }

  function setHandler(el, ev, fn) {
    el.__h = el.__h || {};
    el.__h[ev] = fn;
    el.__l = el.__l || {};
    if (!el.__l[ev]) {
      el.__l[ev] = true;
      el.addEventListener(ev, function (e) {
        var h = el.__h && el.__h[ev];
        if (typeof h === 'function') h(e);
      });
    }
  }

  // ---------- build ----------
  function build(nodes, scopes, ctx, out) {
    for (var i = 0; i < nodes.length; i++) buildNode(nodes[i], scopes, ctx, out);
    return out;
  }

  function buildNode(node, scopes, ctx, out) {
    if (node.nodeType === 3) {
      out.push(document.createTextNode(node.nodeValue.indexOf('{{') < 0 ? node.nodeValue : interp(node.nodeValue, scopes)));
      return;
    }
    if (node.nodeType !== 1) return;

    if (node.localName === 'template') {
      if (node.hasAttribute('data-for')) {
        var list = holeValue(node.getAttribute('list'), scopes) || [];
        var as = node.getAttribute('as') || 'item';
        for (var i = 0; i < list.length; i++) {
          var sc = {}; sc[as] = list[i]; sc.$index = i;
          build(node.content.childNodes, scopes.concat([sc]), ctx, out);
        }
        return;
      }
      if (node.hasAttribute('data-if')) {
        if (holeValue(node.getAttribute('value'), scopes)) build(node.content.childNodes, scopes, ctx, out);
        return;
      }
      if (node.hasAttribute('data-import')) {
        var props = {};
        for (var a = 0; a < node.attributes.length; a++) {
          var at = node.attributes[a];
          if (/^(data-import|name|hint-)/.test(at.name)) continue;
          var key = at.name.replace(/-([a-z])/g, function (_, c) { return c.toUpperCase(); });
          props[key] = WHOLE.test(at.value) ? holeValue(at.value, scopes) : interp(at.value, scopes);
        }
        var k = ctx.imports.length;
        ctx.imports.push({ name: node.getAttribute('name'), props: props });
        var host = document.createElement('div');
        host.setAttribute('data-dc-host', ctx.id + ':' + k);
        host.style.display = 'contents';
        out.push(host);
        return;
      }
    }

    var el = document.createElementNS(node.namespaceURI || 'http://www.w3.org/1999/xhtml', node.localName);
    var deferredValue;
    for (var j = 0; j < node.attributes.length; j++) {
      var attr = node.attributes[j];
      var name = attr.name, val = attr.value;
      if (name.indexOf('hint-') === 0) continue;
      var whole = val.match(WHOLE);
      if (name.indexOf('on') === 0 && name.length > 2 && whole) {
        var fn = lookup(whole[1], scopes);
        if (typeof fn === 'function') setHandler(el, eventName(name, node), fn);
        continue;
      }
      var v = whole ? lookup(whole[1], scopes) : (val.indexOf('{{') >= 0 ? interp(val, scopes) : val);
      if (name === 'checked') { el.__c = !!v && v !== 'false'; if (el.__c) el.setAttribute('checked', ''); continue; }
      if (name === 'value' && (el.localName === 'input' || el.localName === 'select' || el.localName === 'textarea')) {
        deferredValue = v == null ? '' : String(v); el.__v = deferredValue; continue;
      }
      if (v === false || v == null) continue;
      if (v === true) v = '';
      el.setAttribute(name, mapUrl(name, String(v)));
    }
    var kids = node.localName === 'template' ? node.content.childNodes : node.childNodes;
    var built = build(kids, scopes, ctx, []);
    for (var b = 0; b < built.length; b++) el.appendChild(built[b]);
    if (deferredValue !== undefined) el.value = deferredValue;
    if (el.__c !== undefined) el.checked = el.__c;
    out.push(el);
  }

  function holeValue(raw, scopes) {
    if (raw == null) return undefined;
    var m = raw.match(WHOLE);
    return m ? lookup(m[1], scopes) : raw;
  }

  // ---------- morph ----------
  function sameKind(a, b) {
    return a.nodeType === b.nodeType && (a.nodeType !== 1 || (a.localName === b.localName && a.namespaceURI === b.namespaceURI));
  }

  function morphChildren(oldP, newKids) {
    var i = 0;
    for (; i < newKids.length; i++) {
      var o = oldP.childNodes[i], n = newKids[i];
      if (!o) { oldP.appendChild(n); continue; }
      if (!sameKind(o, n)) { oldP.replaceChild(n, o); continue; }
      if (o.nodeType === 3) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; continue; }
      morphEl(o, n);
    }
    while (oldP.childNodes.length > newKids.length) oldP.removeChild(oldP.lastChild);
  }

  function morphEl(o, n) {
    var host = o.getAttribute && o.getAttribute('data-dc-host');
    if (host && host !== n.getAttribute('data-dc-host')) { o.parentNode.replaceChild(n, o); return; }
    // attributes
    var na = n.attributes, oa = o.attributes, i;
    for (i = oa.length - 1; i >= 0; i--) if (!n.hasAttribute(oa[i].name)) o.removeAttribute(oa[i].name);
    for (i = 0; i < na.length; i++) if (o.getAttribute(na[i].name) !== na[i].value) o.setAttribute(na[i].name, na[i].value);
    // handlers
    if (n.__h) { for (var ev in n.__h) setHandler(o, ev, n.__h[ev]); }
    if (o.__h) { for (var ev2 in o.__h) if (!n.__h || !n.__h[ev2]) o.__h[ev2] = null; }
    if (host) return; // child component manages its own content
    if (o.localName === 'video') return; // keep playback
    morphChildren(o, Array.prototype.slice.call(n.childNodes));
    if (n.__v !== undefined && o.value !== n.__v) o.value = n.__v;
    if (n.__c !== undefined && o.checked !== n.__c) o.checked = n.__c;
  }

  // ---------- mount ----------
  var registry = {};
  function getDef(name) {
    if (registry[name]) return registry[name];
    var tpl = document.getElementById('dc-' + name);
    var script = document.querySelector('script[type="text/x-dc"][data-name="' + name + '"]');
    if (!tpl || !script) throw new Error('Komponente nav atrasta: ' + name);
    var Cls = new Function('DCLogic', script.textContent + '\n;return Component;')(DCLogic);
    registry[name] = { tpl: tpl, Cls: Cls };
    return registry[name];
  }

  function Mount(name, props, host) {
    var def = getDef(name);
    this.id = 'm' + (++uid);
    this.name = name;
    this.host = host;
    this.tpl = def.tpl;
    this.inst = new def.Cls(props || {});
    this.inst.props = props || {};
    this.inst.state = this.inst.state || {};
    this.inst.__mount = this;
    this.kids = [];
    this.first = true;
    this.render();
    if (typeof this.inst.componentDidMount === 'function') this.inst.componentDidMount();
  }
  Mount.prototype.schedule = function () {
    var self = this;
    if (self.pending) return;
    self.pending = true;
    (window.queueMicrotask || setTimeout)(function () { self.pending = false; self.render(); });
  };
  Mount.prototype.render = function () {
    var vals = typeof this.inst.renderVals === 'function' ? (this.inst.renderVals() || {}) : {};
    var ctx = { id: this.id, imports: [] };
    var nodes = build(this.tpl.content.childNodes, [vals], ctx, []);
    if (this.first) {
      for (var i = 0; i < nodes.length; i++) this.host.appendChild(nodes[i]);
      this.first = false;
    } else {
      morphChildren(this.host, nodes);
    }
    for (var k = 0; k < ctx.imports.length; k++) {
      var spec = ctx.imports[k];
      var h = this.host.querySelector('[data-dc-host="' + this.id + ':' + k + '"]');
      if (!h) continue;
      var kid = this.kids[k];
      if (kid && kid.name === spec.name && kid.host === h) {
        kid.inst.props = spec.props;
        kid.render();
      } else {
        h.innerHTML = '';
        this.kids[k] = new Mount(spec.name, spec.props, h);
      }
    }
    this.kids.length = ctx.imports.length;
    startVideos(this.host);
  };

  function startVideos(root) {
    var vids = root.querySelectorAll('video');
    for (var i = 0; i < vids.length; i++) {
      var v = vids[i];
      if (v.__started) continue;
      v.__started = true;
      if (v.hasAttribute('muted')) v.muted = true;
      if (v.hasAttribute('playsinline')) v.playsInline = true;
      if (v.hasAttribute('autoplay')) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    }
  }

  function boot() {
    var app = document.getElementById('app');
    if (!app) return;
    app.innerHTML = '';
    new Mount('page', {}, app);
    if (location.hash) {
      var t = document.getElementById(location.hash.slice(1));
      if (t) setTimeout(function () { t.scrollIntoView(); }, 50);
    }
  }

  // Pirms lapas atveidošanas ielādē nomainīto bilžu sarakstu (ne ilgāk par 1,5 s)
  function start() {
    var base = window.DC_SUPABASE_URL;
    if (!base || !window.fetch) { boot(); return; }
    var done = false;
    var go = function () { if (!done) { done = true; boot(); } };
    setTimeout(go, 1500);
    fetch(base + '/storage/v1/object/public/site-media/site-media.json?v=' + Math.floor(Date.now() / 60000))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && typeof j === 'object') window.DC_MEDIA = j; go(); })
      .catch(go);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
