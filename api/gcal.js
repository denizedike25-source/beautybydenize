// Google kalendāra aizņemtie laiki rezervācijām un admin panelim.
// Google kalendārā nekas netiek mainīts — funkcija tikai nolasa kalendāra slepeno iCal adresi.
//
// Vercel → Settings → Environment Variables:
//   GOOGLE_ICS_URL, GOOGLE_ICS_URL_2, GOOGLE_ICS_URL_3, GOOGLE_ICS_URL_4 … — katram Google kalendāram sava
//   „Slepenā adrese iCal formātā” (Settings → kalendārs → Integrate calendar). Pieraksti no visiem kalendāriem tiek apvienoti.
//
// Tiek ņemti tikai skaistumkopšanas pieraksti (skat. KEYWORDS).
//
// GET /api/gcal?from=2026-12-01&to=2026-12-31
//   → { busy: [{ day: '2026-12-03', start: '10:00', end: '11:30' }] }  (bez nosaukumiem — redz visi)
//   Ar admin pieteikšanās tokenu (Authorization: Bearer …) atbildē ir arī notikuma nosaukums.
const ical = require('node-ical');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://yqdighkicockedvglrjy.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'sb_publishable_uA3tKLvGBVwNyQ22F4szHA_ph1W8h4B';
const TZ = 'Europe/Riga';

// Ņem vērā tikai skaistumkopšanas pierakstus — personīgie notikumi (ārsts, sports u. c.) netiek rādīti.
// Notikums tiek ņemts, ja tā nosaukumā vai aprakstā ir kāds no šiem vārdiem (lielie/mazie burti un garumzīmes nav svarīgas).
// Sarakstu var mainīt Vercel mainīgajā GCAL_KEYWORDS (vārdi atdalīti ar komatu).
const KEYWORDS = (process.env.GCAL_KEYWORDS ||
  'make-up,makeup,make up,meikap,grim,vizaz,uzac,skrop,lamin,brow,lash,sej,facial,peel,glow,sebo,procedur,bridal,ligav,kaz,meistarklas,masterclass,ballit,fotosesij,izbrauk,klient')
  .split(',').map((w) => norm(w.trim())).filter(Boolean);
function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
// Notikumi, kuru laikā kabinets ir aizņemts (piemēram, „PAULA”) — šajā laikā rezervēt nevar,
// bet tās nav Denizes klientes. Sarakstu var mainīt Vercel mainīgajā GCAL_BLOCKERS (vārdi ar komatu).
const BLOCKERS = (process.env.GCAL_BLOCKERS || 'paula')
  .split(',').map((w) => norm(w.trim())).filter(Boolean);
function isBlocker(ev) {
  const txt = norm(typeof ev.summary === 'string' ? ev.summary : (ev.summary && ev.summary.val) || '');
  return BLOCKERS.some((w) => txt.includes(w));
}
function isBeauty(ev) {
  const txt = norm((typeof ev.summary === 'string' ? ev.summary : (ev.summary && ev.summary.val) || '') + ' ' + (typeof ev.description === 'string' ? ev.description : ''));
  return KEYWORDS.some((w) => txt.includes(w));
}

const fmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});
// Datums un laiks Rīgas laikā: ['2026-12-03', '10:00']
function local(d) {
  const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, x.value]));
  return [p.year + '-' + p.month + '-' + p.day, p.hour + ':' + p.minute];
}
function addDay(day, n) {
  const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Sadala notikumu pa dienām (vairāku dienu notikumiem)
function toSlots(start, end, fullDay, title) {
  const out = [];
  if (fullDay) {
    const s = local(start)[0];
    const e = end ? local(end)[0] : addDay(s, 1);
    for (let d = s; d < e || d === s; d = addDay(d, 1)) { out.push({ day: d, start: '00:00', end: '24:00', title }); if (addDay(d, 1) >= e) break; }
    return out;
  }
  const [sd, st] = local(start);
  const [ed, et] = local(end || start);
  if (sd === ed) { out.push({ day: sd, start: st, end: et === st ? st : et, title }); return out; }
  out.push({ day: sd, start: st, end: '24:00', title });
  for (let d = addDay(sd, 1); d < ed; d = addDay(d, 1)) out.push({ day: d, start: '00:00', end: '24:00', title });
  if (et !== '00:00') out.push({ day: ed, start: '00:00', end: et, title });
  return out;
}

async function isAdmin(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return false;
  try {
    const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/is_admin', {
      method: 'POST', headers: { apikey: SUPABASE_KEY, Authorization: auth, 'Content-Type': 'application/json' }, body: '{}'
    });
    return r.ok && (await r.json()) === true;
  } catch (e) { return false; }
}

module.exports = async function handler(req, res) {
  const clean = (u) => String(u || '').trim().replace(/^["']|["']$/g, '').replace(/^webcal:\/\//i, 'https://');
  const envKeys = Object.keys(process.env).filter((k) => /^GOOGLE_ICS_URL(_\d+)?$/.test(k)).sort();
  const urls = [...new Set(envKeys.flatMap((k) => String(process.env[k]).split(/[\s,]+/)).map(clean).filter((u) => /^https?:\/\//i.test(u)))];
  if (!urls.length) { res.status(200).json({ busy: [], configured: false }); return; }
  const today = local(new Date())[0];
  const q = req.query || {};
  const from = /^\d{4}-\d{2}-\d{2}$/.test(q.from || '') ? q.from : today;
  let to = /^\d{4}-\d{2}-\d{2}$/.test(q.to || '') ? q.to : addDay(from, 62);
  if (to > addDay(from, 400)) to = addDay(from, 400);
  try {
    const admin = await isAdmin(req);
    // Visi kalendāri vienlaikus; ja kāds neatbild, pārējie tik un tā tiek parādīti
    const results = await Promise.all(urls.map(async (u) => {
      try { const r = await fetch(u); if (!r.ok) return { err: r.status }; return { data: ical.sync.parseICS(await r.text()) }; }
      catch (e) { return { err: 'tīkls' }; }
    }));
    const failed = results.filter((x) => x.err).map((x, i) => x.err);
    if (failed.length === results.length) throw new Error('Kalendārs neatbildēja (' + failed.join(', ') + ')');
    const data = {};
    results.forEach((x, i) => { if (x.data) Object.entries(x.data).forEach(([k, v]) => { data[i + ':' + k] = v; }); });
    const winFrom = new Date(from + 'T00:00:00Z'); winFrom.setUTCDate(winFrom.getUTCDate() - 1);
    const winTo = new Date(addDay(to, 2) + 'T00:00:00Z');
    const busy = [];
    let skipped = 0; // notikumi periodā, kas nav atpazīti kā skaistumkopšanas pieraksti
    for (const ev of Object.values(data)) {
      if (!ev || ev.type !== 'VEVENT' || ev.status === 'CANCELLED') continue;
      if (String(ev.transparency || '').toUpperCase() === 'TRANSPARENT') continue; // „Brīvs” notikums netraucē rezervācijām
      const block = isBlocker(ev); // kabinets aizņemts (piem. PAULA)
      const beauty = block || isBeauty(ev); // tikai make-up, uzacis, skropstas un līdzīgi pieraksti
      const title = typeof ev.summary === 'string' ? ev.summary : (ev.summary && ev.summary.val) || 'Aizņemts';
      let items;
      if (ev.rrule) {
        items = ical.expandRecurringEvent(ev, { from: winFrom, to: winTo, expandOngoing: true }).map((i) => ({ start: i.start, end: i.end, full: i.isFullDay, title: (i.summary && (i.summary.val || i.summary)) || title }));
      } else if (ev.recurrenceid) {
        continue; // izmainītos atkārtojumus jau iekļauj expandRecurringEvent
      } else {
        items = [{ start: ev.start, end: ev.end, full: ev.datetype === 'date' || (ev.start && ev.start.dateOnly), title }];
      }
      for (const it of items) {
        if (!it.start) continue;
        const slots = toSlots(it.start, it.end, it.full, it.title).filter((s) => s.day >= from && s.day <= to && s.end > s.start);
        if (!beauty) { if (slots.length) skipped++; continue; }
        for (const s of slots) busy.push(admin ? (block ? { ...s, block: true } : s) : { day: s.day, start: s.start, end: s.end });
      }
    }
    // Viens un tas pats pieraksts vairākos kalendāros — rāda vienreiz
    const seen = new Set();
    for (let i = busy.length - 1; i >= 0; i--) { const k = busy[i].day + busy[i].start + busy[i].end + (busy[i].title || ''); if (seen.has(k)) busy.splice(i, 1); else seen.add(k); }
    busy.sort((a, b) => (a.day + a.start < b.day + b.start ? -1 : 1));
    res.setHeader('Cache-Control', admin ? 'private, no-store' : 's-maxage=120, stale-while-revalidate=300');
    res.status(200).json({ busy, configured: true, calendars: urls.length, failed: failed.length, skipped });
  } catch (e) {
    res.status(200).json({ busy: [], configured: true, error: String(e.message || e) });
  }
};
