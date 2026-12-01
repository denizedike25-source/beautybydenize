// Vercel Cron katru dienu izsauc šo funkciju (skat. vercel.json),
// lai Supabase bezmaksas projekts netiktu apturēts neaktivitātes dēļ.
const URL = process.env.SUPABASE_URL || 'https://yqdighkicockedvglrjy.supabase.co';
const KEY = process.env.SUPABASE_KEY || 'sb_publishable_uA3tKLvGBVwNyQ22F4szHA_ph1W8h4B';

module.exports = async function handler(req, res) {
  try {
    const r = await fetch(URL + '/rest/v1/rpc/keepalive', {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: '{}'
    });
    const at = await r.text();
    res.status(r.ok ? 200 : 502).json({ ok: r.ok, status: r.status, at });
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e) });
  }
};
