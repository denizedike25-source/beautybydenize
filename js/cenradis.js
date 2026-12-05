/* Beauty by Denize — make-up cenrāža zīmētājs admin panelim.
   Dizains ir tieši tāds pats kā cenradis.html: teksts tiek izkārtots ar parasto HTML/CSS
   (neredzamā blokā), tad katrs burts un līnija tiek pārzīmēti uz <canvas>, lai varētu
   saglabāt bildi un uzlikt teksta slāni virs video. */
(function () {
  var W = 1080, H = 1620;
  var DEFAULT = {
    brand: 'Beauty by Denize',
    title: 'Make-up\ncenrādis',
    subtitle: 'Make-up pakalpojumi',
    services: [
      { tier: 'Premium', name: 'Soft glam', price: '40 €', dur: 'Līdz 60 minūtēm',
        items: ['5 minūšu konsultācija', 'Klasiskā sejas modelēšana', 'Smokey acu ēnojums', 'Sakoptas un noformētas uzacis', 'Skropstu pielikšana', 'Lūpu noformējums'] },
      { tier: 'Signature', name: 'Instagram\nmodel look', price: '55 €', dur: '60–90 minūtes',
        items: ['Konsultācija: 15–30 min', 'Sejas modelēšana: dimensionālā PRO / Instagram versija', 'Anatomisks make-up, izveidots tieši Tev', 'Jebkura tehnika: kaķacis, izvilktais smokey, monohroms vai krāsains make-up', 'Skropstu pielikšana', 'Ombre lūpas, skaidra kontūra un vaigu kaulu akcentēšana', 'Make-up atjaunošanas komplekts'] }
    ],
    tagline: 'Tava skaistuma akcents.\nTavs īpašais brīdis.'
  };

  var THEMES = {
    light: { bg: '#F4ECE3', fg: '#3B2418', cap: '#8A5A3C', num: '#B08A5E', rule: '#B08A5E', vline: '#D6B98C', frame: '#D6B98C', dot: '#D6B98C', list: '#3B2418', tag: '#5A3826', logo: 'assets/img/cenradis-logo.png' },
    dark: { bg: '#2A1910', fg: '#F6E9E4', cap: '#D6B98C', num: '#D6B98C', rule: '#D6B98C', vline: 'rgba(214,185,140,.55)', frame: 'rgba(214,185,140,.8)', dot: '#D6B98C', list: '#E6D3C8', tag: '#E6D3C8', logo: 'assets/img/cenradis-logo-dark.png' }
  };

  var SERIF = '"CG Lining", "Cormorant Garamond", Georgia, serif';
  var SANS = 'Manrope, Helvetica, Arial, sans-serif';

  function css(T) {
    return '' +
      '.prl{position:fixed;left:-30000px;top:0;width:' + W + 'px;height:' + H + 'px;pointer-events:none;contain:layout}' +
      '.prl *{box-sizing:border-box}' +
      '.prl .card{position:relative;width:' + W + 'px;height:' + H + 'px;padding:82px 96px 56px;display:flex;flex-direction:column;align-items:center;color:' + T.fg + ';font-family:' + SANS + ';font-weight:300;font-size:calc(21px*var(--k))}' +
      '.prl .brand{font-family:' + SERIF + ';font-weight:300;text-transform:uppercase;letter-spacing:.06em;font-size:58px;line-height:1;margin:0;color:' + T.fg + '}' +
      '.prl .cap{text-transform:uppercase;letter-spacing:.32em;font-weight:500;font-size:17px;color:' + T.cap + ';margin:-6px 0 6px;text-align:center}' +
      '.prl .title{font-family:' + SERIF + ';font-weight:300;text-transform:uppercase;letter-spacing:.04em;font-size:calc(94px*var(--t));line-height:.98;margin:28px 0 0;text-align:center;color:' + T.fg + '}' +
      '.prl .rule{display:flex;align-items:center;gap:14px;width:100%;margin:calc(24px*var(--k)) 0}' +
      '.prl .rule span{flex:1;height:1px}' +
      '.prl .rule i{font-style:normal;color:' + T.rule + ';font-size:20px;line-height:1;font-family:' + SANS + '}' +
      '.prl .svc{display:grid;grid-template-columns:118px 1px 290px 1px 1fr;column-gap:30px;width:100%;align-items:start}' +
      '.prl .num{font-family:' + SERIF + ';font-weight:300;font-size:calc(92px*var(--k));line-height:.9;color:' + T.num + ';margin-top:-4px}' +
      '.prl .vline{align-self:stretch}' +
      '.prl .tier{font-size:15px;letter-spacing:.3em;text-transform:uppercase;font-weight:500;color:' + T.cap + '}' +
      '.prl .name{font-family:' + SERIF + ';font-weight:400;text-transform:uppercase;font-size:calc(44px*var(--k));line-height:1.02;letter-spacing:.02em;margin-top:10px;color:' + T.fg + '}' +
      '.prl .price{font-family:' + SERIF + ';font-weight:300;font-size:calc(92px*var(--k));line-height:1;margin-top:calc(16px*var(--k));color:' + T.fg + '}' +
      '.prl .dur{font-size:15px;letter-spacing:.26em;text-transform:uppercase;font-weight:500;color:' + T.cap + ';margin-top:10px}' +
      '.prl ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:calc(9px*var(--k));line-height:1.32;font-weight:400;color:' + T.list + '}' +
      '.prl li{position:relative;padding-left:26px}' +
      '.prl li b{position:absolute;left:2px;top:.52em;width:8px;height:8px;border-radius:50%}' +
      '.prl .tag{margin-top:calc(26px*var(--k));text-align:center;font-size:17px;letter-spacing:.34em;text-transform:uppercase;font-weight:500;line-height:1.8;color:' + T.tag + '}' +
      '.prl .logo{display:block;height:calc(200px*var(--k));margin-top:calc(18px*var(--k));margin-bottom:-10px}' +
      '.prl .grow{flex:1 1 0;min-height:0}';
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function lines(s) { return esc(s).split(/\n/).join('<br>'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function html(d) {
    var h = '<div class="card">' +
      '<h1 class="brand">' + esc(d.brand) + '</h1>' +
      '<div class="title">' + lines(d.title) + '</div>' +
      '<div class="rule"><span></span><i>✦</i><span></span></div>' +
      '<div class="cap">' + esc(d.subtitle) + '</div>' +
      '<div class="rule"><span></span><i>✦</i><span></span></div>';
    (d.services || []).forEach(function (s, i) {
      if (i) h += '<div class="rule"><span></span><i>✦</i><span></span></div>';
      h += '<div class="svc"><div class="num">' + pad(i + 1) + '</div><div class="vline"></div><div>' +
        (s.tier ? '<div class="tier">' + esc(s.tier) + ' —</div>' : '') +
        '<div class="name">' + lines(s.name) + '</div>' +
        '<div class="price">' + esc(s.price) + '</div>' +
        (s.dur ? '<div class="dur">' + esc(s.dur) + '</div>' : '') +
        '</div><div class="vline"></div><ul>' +
        (s.items || []).filter(function (t) { return String(t).trim(); }).map(function (t) { return '<li><b></b>' + esc(t) + '</li>'; }).join('') +
        '</ul></div>';
    });
    h += '<div class="rule" style="margin-bottom:0"><span></span><i>✦</i><span></span></div>' +
      '<div class="tag">' + lines(d.tagline) + '</div>' +
      
      '<img class="logo" alt="">' +
      '</div>';
    return h;
  }

  var fontsReady = null;
  function loadFonts(base) {
    if (fontsReady) return fontsReady;
    var faces = [300, 400, 500].map(function (w) {
      var f = new FontFace('CG Lining', 'url(' + base + 'assets/fonts/cg-lnum-' + w + '.woff2)', { weight: String(w), unicodeRange: 'U+0030-0039, U+20AC' });
      document.fonts.add(f);
      return f.load().catch(function () {});
    });
    var specs = ['300 60px "Cormorant Garamond"', '400 60px "Cormorant Garamond"', '500 60px "Cormorant Garamond"', '300 20px Manrope', '400 20px Manrope', '500 20px Manrope', '300 60px "CG Lining"', '400 60px "CG Lining"'];
    fontsReady = Promise.race([
      Promise.all(faces.concat(specs.map(function (s) { return document.fonts.load(s, 'ĀāBb01✦').catch(function () {}); }))),
      new Promise(function (r) { setTimeout(r, 4000); })
    ]);
    return fontsReady;
  }

  var imgCache = {};
  function loadImg(src) {
    if (imgCache[src]) return imgCache[src];
    imgCache[src] = new Promise(function (res) {
      var im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = src;
      setTimeout(function () { res(im.naturalWidth ? im : null); }, 8000);
    });
    return imgCache[src];
  }

  // Uzzīmē cenrāža slāni. opts: { theme: 'light'|'dark', transparent: bool, scale: number, base: '' }
  async function renderLayer(data, opts) {
    opts = opts || {};
    var T = THEMES[opts.theme === 'light' ? 'light' : 'dark'];
    var scale = opts.scale || 1, base = opts.base || '';
    await loadFonts(base);
    var logo = await loadImg(base + T.logo);

    var host = document.createElement('div');
    host.className = 'prl';
    host.innerHTML = '<style>' + css(T) + '</style>' + html(data);
    document.body.appendChild(host);
    var card = host.querySelector('.card');
    var im = host.querySelector('.logo');
    if (logo) { im.src = logo.src; } else { im.style.display = 'none'; }
    // proporcijas logo augstumam, lai izkārtojums būtu pareizs vēl pirms bilde ielādēta
    if (logo) im.style.width = 'calc(' + (200 * logo.naturalWidth / logo.naturalHeight) + 'px*var(--k))';

    // ja saturs neietilpst, viss pakāpeniski samazinās
    var k = 1, tk = 1;
    for (var i = 0; i < 30; i++) {
      card.style.setProperty('--k', k); card.style.setProperty('--t', tk);
      var over = card.scrollHeight - H;
      if (over <= 0) break;
      k -= 0.025; tk = Math.max(0.8, tk - 0.02);
      if (k < 0.6) break;
    }
    var c = document.createElement('canvas'); c.width = W * scale; c.height = H * scale;
    var x = c.getContext('2d'); x.scale(scale, scale);
    var o = card.getBoundingClientRect();
    if (!opts.transparent) { x.fillStyle = T.bg; x.fillRect(0, 0, W, H); }

    // rāmis
    x.strokeStyle = T.frame; x.lineWidth = 1.5; x.strokeRect(34 + 0.75, 34 + 0.75, W - 68 - 1.5, H - 68 - 1.5);
    x.strokeStyle = 'rgba(214,185,140,.55)'; x.lineWidth = 1; x.strokeRect(43.5 + 0.5, 43.5 + 0.5, W - 87 - 1, H - 87 - 1);

    function R(el) { var r = el.getBoundingClientRect(); return { l: r.left - o.left, t: r.top - o.top, w: r.width, h: r.height }; }
    // līnijas ar pāreju malās
    host.querySelectorAll('.rule span').forEach(function (s) {
      var r = R(s), gr = x.createLinearGradient(r.l, 0, r.l + r.w, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.18, T.rule); gr.addColorStop(0.82, T.rule); gr.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = gr; x.fillRect(r.l, r.t, r.w, 1);
    });
    host.querySelectorAll('.vline').forEach(function (s) { var r = R(s); x.fillStyle = T.vline; x.fillRect(r.l, r.t, 1, r.h); });
    host.querySelectorAll('li b').forEach(function (s) { var r = R(s); x.fillStyle = T.dot; x.beginPath(); x.arc(r.l + r.w / 2, r.t + r.h / 2, r.w / 2, 0, Math.PI * 2); x.fill(); });
    if (logo && im.style.display !== 'none') { var lr = R(im); x.drawImage(logo, lr.l, lr.t, lr.w, lr.h); }

    // teksts: katrs burts tieši tur, kur to novieto pārlūks
    var walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT, null);
    var node, range = document.createRange();
    while ((node = walker.nextNode())) {
      var txt = node.nodeValue; if (!txt.trim()) continue;
      var cs = getComputedStyle(node.parentElement);
      x.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      x.fillStyle = cs.color; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
      var up = cs.textTransform === 'uppercase';
      for (var j = 0; j < txt.length; j++) {
        var ch = txt[j]; if (/\s/.test(ch)) continue;
        range.setStart(node, j); range.setEnd(node, j + 1);
        var rs = range.getClientRects(); if (!rs.length) continue;
        var rr = rs[0], g2 = up ? ch.toUpperCase() : ch;
        var m = x.measureText(g2), asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
        var by = (asc != null && desc != null) ? rr.top - o.top + (rr.height - (asc + desc)) / 2 + asc : rr.bottom - o.top - rr.height * 0.22;
        x.fillText(g2, rr.left - o.left, by);
      }
    }
    var fits = card.scrollHeight <= H + 1;
    host.remove();
    return { canvas: c, fits: fits, k: k };
  }

  // fona foto vai video kadrs "cover" + brūns pārklājums kā cenrāža foto versijā
  function drawMedia(x, v, Wd, Hd) {
    var vw = v.videoWidth || v.naturalWidth || 2, vh = v.videoHeight || v.naturalHeight || 3, sc = Math.max(Wd / vw, Hd / vh);
    var dw = vw * sc, dh = vh * sc;
    x.fillStyle = '#2A1910'; x.fillRect(0, 0, Wd, Hd);
    try { x.drawImage(v, (Wd - dw) / 2, (Hd - dh) * 0.22, dw, dh); } catch (e) {}
    var g = x.createLinearGradient(0, 0, 0, Hd);
    g.addColorStop(0, 'rgba(30,18,11,.80)'); g.addColorStop(0.4, 'rgba(30,18,11,.86)'); g.addColorStop(1, 'rgba(30,18,11,.90)');
    x.fillStyle = g; x.fillRect(0, 0, Wd, Hd);
  }

  window.BBDPriceList = { W: W, H: H, DEFAULT: DEFAULT, renderLayer: renderLayer, drawMedia: drawMedia, clone: function (d) { return JSON.parse(JSON.stringify(d || DEFAULT)); } };
})();
