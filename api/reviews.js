// Google atsauksmes mājaslapas sākumlapai (Places API New).
// Vercel → Settings → Environment Variables jāieliek:
//   GOOGLE_PLACES_API_KEY — Google Cloud API atslēga ar ieslēgtu „Places API (New)”
//   GOOGLE_PLACE_ID       — Beauty by Denize uzņēmuma Place ID (sākas ar „ChIJ…”)
// Atbilde tiek kešota 6 stundas, lai Google netiktu prasīts pie katra apmeklējuma.
module.exports = async function handler(req, res) {
  const key = process.env.GOOGLE_PLACES_API_KEY, id = process.env.GOOGLE_PLACE_ID;
  if (!key || !id) { res.status(503).json({ ok: false, error: 'GOOGLE_PLACES_API_KEY vai GOOGLE_PLACE_ID nav iestatīts' }); return; }
  try {
    const r = await fetch('https://places.googleapis.com/v1/places/' + encodeURIComponent(id) + '?languageCode=lv', {
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'rating,userRatingCount,reviews,googleMapsUri' }
    });
    const j = await r.json();
    if (!r.ok) { res.status(502).json({ ok: false, error: (j.error && j.error.message) || 'Google kļūda' }); return; }
    const reviews = (j.reviews || [])
      .filter((v) => (v.rating || 0) >= 4 && ((v.originalText && v.originalText.text) || (v.text && v.text.text)))
      .map((v) => {
        const name = (v.authorAttribution && v.authorAttribution.displayName) || 'Google lietotājs';
        return {
          name,
          init: name.trim().charAt(0).toUpperCase(),
          rating: v.rating,
          text: (v.originalText && v.originalText.text) || v.text.text,
          when: v.relativePublishTimeDescription || '',
          link: (v.authorAttribution && v.authorAttribution.uri) || ''
        };
      });
    res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400');
    res.status(200).json({ ok: true, rating: j.rating || null, count: j.userRatingCount || 0, url: j.googleMapsUri || '', placeId: id, reviews });
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e) });
  }
};
