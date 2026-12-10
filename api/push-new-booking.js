// Push paziņojums Denizes telefonam par jaunu klientes rezervāciju (admin panelis kā lietotne sākuma ekrānā).
// Funkciju izsauc datubāze (Supabase trigeris ar pg_net) uzreiz pēc klientes rezervācijas — supabase/2026-12-pazinojumi.sql.
//
// Vercel → Settings → Environment Variables:
//   VAPID_PRIVATE_KEY — privātā atslēga (publiskā ir zemāk un admin.html)
//
// POST /api/push-new-booking  { "id": "<rezervācijas uuid>" }
// Datus un adresātus funkcija nolasa no datubāzes (push_payload: tikai svaiga, vēl nepaziņota klientes rezervācija).
const webpush = require('web-push');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://yqdighkicockedvglrjy.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'sb_publishable_uA3tKLvGBVwNyQ22F4szHA_ph1W8h4B';
const VAPID_PUBLIC = 'BGT4UMdkb-aPR8H19Da00IaXBVfe0AXZXwOAFfuqAxEp4DmA3GT_p7LfbDz-wocTUPwVvhtisAlyI1cohs6ROT4';
const MON = ['janv.', 'febr.', 'marts', 'apr.', 'maijs', 'jūn.', 'jūl.', 'aug.', 'sept.', 'okt.', 'nov.', 'dec.'];
const WD = ['Sv', 'P', 'O', 'T', 'C', 'Pk', 'S'];

async function rpc(name, args) {
  const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + name, {
    method: 'POST', headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args)
  });
  return r.ok ? r.json() : null;
}

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'POST') { res.status(405).json({ ok: false }); return; }
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const id = String(body.id || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) { res.status(400).json({ ok: false, error: 'id' }); return; }
    if (!process.env.VAPID_PRIVATE_KEY) { res.status(200).json({ ok: false, configured: false }); return; }

    const p = await rpc('push_payload', { p_id: id });
    if (!p || !Array.isArray(p.subs)) { res.status(200).json({ ok: false, error: 'nav atrasta' }); return; }
    if (!p.subs.length) { res.status(200).json({ ok: true, sent: 0 }); return; }

    webpush.setVapidDetails('mailto:denizedike25@gmail.com', VAPID_PUBLIC, process.env.VAPID_PRIVATE_KEY);
    const d = new Date(p.day + 'T12:00:00Z');
    const when = WD[d.getUTCDay()] + ', ' + d.getUTCDate() + '. ' + MON[d.getUTCMonth()] + ' plkst. ' + p.time;
    const payload = JSON.stringify({
      title: 'Jauna rezervācija · ' + p.client,
      body: p.service + '\n' + when + '\nSpied, lai apstiprinātu',
      badge: p.pending || 1, tag: 'rez-' + id, url: '/admin.html'
    });
    let sent = 0;
    await Promise.all(p.subs.map(async (s) => {
      try { await webpush.sendNotification(s, payload, { TTL: 86400, urgency: 'high' }); sent++; }
      catch (e) { if (e && (e.statusCode === 404 || e.statusCode === 410)) await rpc('push_remove', { p_endpoint: s.endpoint }); }
    }));
    res.status(200).json({ ok: true, sent });
  } catch (e) {
    res.status(200).json({ ok: false, error: String(e.message || e) });
  }
};
