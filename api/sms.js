// SMS klientei, kad Denize admin panelī apstiprina vai noraida rezervāciju.
// Sūta tikai pieteicies admins (Authorization: Bearer <Supabase sesijas tokens>).
// Vercel → Settings → Environment Variables jāieliek (Twilio konts):
//   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN
//   TWILIO_FROM — sūtītāja vārds (piem. BeautyDeni, līdz 11 burtiem) vai Twilio tālruņa numurs
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://yqdighkicockedvglrjy.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'sb_publishable_uA3tKLvGBVwNyQ22F4szHA_ph1W8h4B';
const PHONE = '+371 26645508';

function normPhone(p) {
  let d = String(p || '').replace(/[^\d+]/g, '');
  if (d.startsWith('00')) d = '+' + d.slice(2);
  if (/^\d{8}$/.test(d)) d = '+371' + d; // Latvijas numurs bez valsts koda
  if (/^371\d{8}$/.test(d)) d = '+' + d;
  return /^\+\d{8,15}$/.test(d) ? d : '';
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ ok: false, error: 'POST' }); return; }
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) { res.status(401).json({ ok: false, error: 'Nav pieteicies' }); return; }
  const H = { apikey: SUPABASE_KEY, Authorization: auth, 'Content-Type': 'application/json' };
  try {
    const a = await fetch(SUPABASE_URL + '/rest/v1/rpc/is_admin', { method: 'POST', headers: H, body: '{}' });
    if (!a.ok || (await a.json()) !== true) { res.status(403).json({ ok: false, error: 'Nav admin' }); return; }
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const kind = body.kind === 'reject' ? 'reject' : 'confirm';
    const id = String(body.id || '').replace(/[^\w-]/g, '');
    if (!id) { res.status(400).json({ ok: false, error: 'Nav rezervācijas' }); return; }
    const r = await fetch(SUPABASE_URL + '/rest/v1/bookings?select=client_name,phone,service,day,start_time&id=eq.' + id, { headers: H });
    const b = r.ok ? (await r.json())[0] : null;
    if (!b) { res.status(404).json({ ok: false, error: 'Rezervācija nav atrasta' }); return; }
    const to = normPhone(b.phone);
    if (!to) { res.status(400).json({ ok: false, error: 'Nederīgs tālruņa numurs: ' + b.phone }); return; }
    const [y, m, d] = b.day.split('-'), when = d + '.' + m + '. plkst. ' + String(b.start_time).slice(0, 5);
    const name = String(b.client_name || '').trim().split(/\s+/)[0];
    const hi = name ? 'Sveika, ' + name + '! ' : 'Sveika! ';
    const text = kind === 'confirm'
      ? hi + 'Tava rezervācija (' + b.service + ') ' + when + ' ir apstiprināta. Uz tikšanos! Beauty by Denize, ' + PHONE
      : hi + 'Diemžēl rezervāciju ' + when + ' nevaru apstiprināt. Lūdzu, izvēlies citu laiku beautybydenize.com vai zvani ' + PHONE + '. Beauty by Denize';
    const sid = process.env.TWILIO_ACCOUNT_SID, tok = process.env.TWILIO_AUTH_TOKEN, from = process.env.TWILIO_FROM;
    if (!sid || !tok || !from) { res.status(503).json({ ok: false, configured: false, error: 'SMS nav iestatīts (Vercel: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM)' }); return; }
    const t = await fetch('https://api.twilio.com/2010-04-01/Accounts/' + sid + '/Messages.json', {
      method: 'POST',
      headers: { Authorization: 'Basic ' + Buffer.from(sid + ':' + tok).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ To: to, From: from, Body: text }).toString()
    });
    const tj = await t.json().catch(() => ({}));
    if (!t.ok) { res.status(502).json({ ok: false, error: tj.message || 'SMS neizdevās' }); return; }
    res.status(200).json({ ok: true, to });
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e.message || e) });
  }
};
