/* Pakalpojumi un cenas — viens saraksts visai vietnei.
   Denize to labo admin panelī (cilne „Pakalpojumi”), tas tiek saglabāts Supabase krātuvē
   site-media/pakalpojumi.json, un no turienes to nolasa lapas „Pakalpojumi” un „Rezervācija”.
   Ja fails vēl nav saglabāts vai nav pieejams, tiek izmantots šis sākotnējais saraksts. */
(function () {
  var DEF = {
    groups: [
      { id: 'makeup', name: 'Make-up', sub: 'Soft glam, glamour look un līgavu grims', items: [
        { name: 'Soft Glam / Glamour make-up', desc: '', dur: 75, price: 40, visit: true },
        { name: 'Bridal morning ritual', desc: 'Dekoltē masāža, grims un dāvana līgavai', dur: 90, price: 70, visit: true },
        { name: 'Izmēģinājuma grims (līgavām)', desc: 'Pirms kāzām, pēc izvēles (nav iekļauts bridal cenā)', dur: 75, price: 40, visit: true },
        { name: 'Meistarklase', desc: '', dur: 180, price: 80, visit: true }
      ] },
      { id: 'laminesana', name: 'Laminēšana', sub: 'Uzacis, skropstas vai abas kopā', items: [
        { name: 'Uzacu laminēšana', desc: '', dur: 35, price: 35, visit: false },
        { name: 'Skropstu laminēšana', desc: '', dur: 30, price: 35, visit: false },
        { name: 'Skropstu & uzacu laminēšana', desc: '', dur: 60, price: 65, visit: false }
      ] },
      { id: 'seja', name: 'Sejas procedūras', sub: '', items: [
        { name: 'Sebo Balance Therapy', desc: 'Sebuma un iekaisumu mazinoša', dur: 75, price: 35, visit: false },
        { name: 'Glow Energy Facial', desc: 'Nogurušai, blāvai ādai', dur: 75, price: 40, visit: false },
        { name: 'Triple Acid Custom Peel', desc: '3 skābju kombinācija', dur: 75, price: 35, visit: false }
      ] }
    ]
  };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  // Sakārto ielādētos datus: grupas paliek tās pašas (tām ir savas bildes lapā), pakalpojumi — no faila
  function clean(d) {
    var out = clone(DEF);
    if (!d || !Array.isArray(d.groups)) return out;
    out.groups.forEach(function (g) {
      var src = d.groups.filter(function (x) { return x && x.id === g.id; })[0];
      if (!src || !Array.isArray(src.items)) return;
      if (typeof src.sub === 'string') g.sub = src.sub;
      g.items = src.items.filter(function (it) { return it && String(it.name || '').trim(); }).map(function (it) {
        var dur = parseInt(it.dur, 10), price = parseFloat(String(it.price).replace(',', '.'));
        return { name: String(it.name).trim(), desc: String(it.desc || '').trim(), dur: dur >= 15 && dur <= 600 ? dur : 60,
          price: isFinite(price) && price >= 0 ? price : 0, visit: !!it.visit, hide: !!it.hide, nobook: !!it.nobook };
      });
    });
    return out;
  }
  function durTxt(m) { m = parseInt(m, 10) || 0; if (m < 120) return m + ' min'; var h = Math.floor(m / 60), r = m % 60; return h + ' h' + (r ? ' ' + r + ' min' : ''); }
  function priceTxt(p) { return String(Math.round(p * 100) / 100).replace('.', ',') + '€'; }
  function link(name) { return /bridal|līgav|izmēģin/i.test(name) ? 'Ligavam.dc.html' : /meistarklas/i.test(name) ? 'Meistarklase.dc.html' : ''; }
  var cache = null;
  function load() {
    if (cache) return cache;
    var base = window.DC_SUPABASE_URL;
    cache = !base ? Promise.resolve(clone(DEF)) :
      fetch(base + '/storage/v1/object/public/site-media/pakalpojumi.json?t=' + Math.floor(Date.now() / 30000))
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { return d ? clean(d) : clone(DEF); })
        .catch(function () { return clone(DEF); });
    return cache;
  }
  window.BBDServices = { def: function () { return clone(DEF); }, clean: clean, load: load, durTxt: durTxt, priceTxt: priceTxt, link: link };
})();
