// Vietnes rezervāciju kopija Google kalendārā (tikai pievienošana).
// Funkciju izsauc datubāze (Supabase trigeris ar pg_net), kad Denize admin panelī klientes rezervāciju APSTIPRINA
// (supabase/2026-12-gcal-pec-apstiprinasanas.sql). Neapstiprinātas rezervācijas Google kalendārā nenonāk.
// Admin panelis Google kalendāru NEKAD nemaina un nedzēš; Denizes pašas pievienotās rezervācijas uz šejieni netiek sūtītas.
//
// Vercel → Settings → Environment Variables:
//   GOOGLE_SA_KEY       — Google Cloud servisa konta atslēga (viss JSON fails kā teksts)
//   GOOGLE_CALENDAR_ID  — kalendāra ID, kurā ierakstīt (Google kalendāra iestatījumos „Kalendāra ID”)
// Kalendārs jākopīgo ar servisa konta e-pastu ar tiesībām „Veikt izmaiņas notikumos”.
//
// POST /api/booking-to-gcal  { "id": "<rezervācijas uuid>" }
// Rezervācijas datus funkcija pati nolasa no datubāzes (tikai tikko apstiprinātas, ne vecāk par 15 min, un tikai klientu rezervācijas).
const crypto = require('crypto');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://yqdighkicockedvglrjy.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'sb_publishable_uA3tKLvGBVwNyQ22F4szHA_ph1W8h4B';
const TZ = 'Europe/Riga';
const GAPI = process.env.GOOGLE_API_BASE || 'https://www.googleapis.com';

const b64url = (b) => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

async function googleToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64url(JSON.stringify({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/calendar.events',
    aud: sa.token_uri || 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600
  }));
  const sig = b64url(crypto.createSign('RSA-SHA256').update(head + '.' + claim).sign(sa.private_key));
  const r = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + head + '.' + claim + '.' + sig
  });
  const j = await r.json();
  if (!r.ok || !j.access_token) throw new Error('Google pieteikšanās neizdevās: ' + (j.error_description || j.error || r.status));
  return j.access_token;
}

function addMinutes(day, time, mins) {
  const [h, m] = time.split(':').map(Number);
  let t = h * 60 + m + mins, d = new Date(day + 'T12:00:00Z');
  while (t >= 1440) { t -= 1440; d.setUTCDate(d.getUTCDate() + 1); }
  return [d.toISOString().slice(0, 10), String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0')];
}

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'POST') { res.status(405).json({ ok: false }); return; }
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const id = String(body.id || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) { res.status(400).json({ ok: false, error: 'id' }); return; }
    if (!process.env.GOOGLE_SA_KEY || !process.env.GOOGLE_CALENDAR_ID) { res.status(200).json({ ok: false, configured: false }); return; }

    // Rezervācija no datubāzes (funkcija booking_for_gcal atdod tikai svaigas klientu rezervācijas)
    const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/booking_for_gcal', {
      method: 'POST', headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_id: id })
    });
    const rows = r.ok ? await r.json() : [];
    const b = Array.isArray(rows) ? rows[0] : rows;
    if (!b) { res.status(200).json({ ok: false, error: 'nav atrasta' }); return; }

    const sa = JSON.parse(process.env.GOOGLE_SA_KEY);
    const token = await googleToken(sa);
    const start = b.start_time.slice(0, 5), [endDay, end] = addMinutes(b.day, start, b.duration_min);
    const lines = [
      'Tālrunis: ' + b.phone,
      b.email ? 'E-pasts: ' + b.email : '',
      'Vieta: ' + (b.place === 'visit' ? 'izbraukums — ' + (b.address || '') : 'studijā'),
      b.price_eur != null ? 'Cena: ' + String(b.price_eur).replace('.00', '') + ' €' + (b.place === 'visit' ? ' + ceļš' : '') : '',
      b.comment ? 'Komentārs: ' + b.comment : ''
    ].filter(Boolean).concat(['', 'Rezervēts caur beautybydenize.com']);
    const event = {
      id: id.replace(/-/g, ''), // vienmēr tas pats ID → atkārtots izsaukums nedublē ierakstu
      summary: b.client_name + ' — ' + b.service,
      description: lines.join('\n'),
      location: b.place === 'visit' ? (b.address || '') : 'Raudas iela 4, Tukums',
      start: { dateTime: b.day + 'T' + start + ':00', timeZone: TZ },
      end: { dateTime: endDay + 'T' + end + ':00', timeZone: TZ }
    };
    const g = await fetch(GAPI + '/calendar/v3/calendars/' + encodeURIComponent(process.env.GOOGLE_CALENDAR_ID) + '/events', {
      method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(event)
    });
    if (g.status === 409) { res.status(200).json({ ok: true, already: true }); return; } // jau ierakstīts
    const gj = await g.json().catch(() => ({}));
    if (!g.ok) throw new Error('Google kalendārs: ' + ((gj.error && gj.error.message) || g.status));
    res.status(200).json({ ok: true });
  } catch (e) {
    res.status(200).json({ ok: false, error: String(e.message || e) });
  }
};
