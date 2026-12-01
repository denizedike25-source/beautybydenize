// Lapu un failu adreses (ģenerēts automātiski)
window.DC_PAGES = {
  "Main": "index.html",
  "Pakalpojumi": "pakalpojumi.html",
  "Portfolio": "portfolio.html",
  "Ligavam": "ligavam.html",
  "Meistarklase": "meistarklase.html",
  "ParMani": "par-mani.html",
  "Kontakti": "kontakti.html",
  "Rezervacija": "rezervacija.html",
  "Admin": "admin.html"
};
window.DC_BLOBS = {
  "0974e88a0f117feb4b546cc5fcd49684": "assets/video/video-06.mp4",
  "140a33bdd6d92e30dab44d1ed2222b63": "assets/video/video-02.mp4",
  "1621bd0981a4e515fa520413622a9085": "assets/video/video-07.mp4",
  "1ef3b3defd43710717a023aa55e9bb8d": "assets/img/denize.jpg",
  "38418926230bdd1223d236dd1ac37d42": "assets/video/video-03.mp4",
  "3d102fb66ccfe9ccd75800a7c008b60a": "assets/img/kosmetika.jpg",
  "3d54c2dbe93610cd2140b3fad052ea38": "assets/img/darbs-04.jpg",
  "3e69356f61304fc06da5ec9652140286": "assets/video/video-05.mp4",
  "42ae4555695f744b79ca43beeadb3c1c": "assets/img/darbs-10.jpg",
  "5c1fb03151ef569e0343c0f91b0e312e": "assets/img/darbs-12.jpg",
  "647a796e234f186b2c64c3c9b1fade7f": "assets/img/laminesana-01.jpg",
  "79f24a418d62ab44a6d1614a3c9cefa2": "assets/img/puderis.jpg",
  "7b883fd130f3fb755703afdc738235b1": "assets/video/video-04.mp4",
  "997ae4e955c196b20cd014c394830db5": "assets/img/denize-2.jpg",
  "a0671184c3084e802b0292711e82fcc5": "assets/img/darbs-01.jpg",
  "a80f0e047b64d9fcaa8c6c4e5ebb7a18": "assets/video/video-01.mp4",
  "c20bad25f14cfdfb69597064d738c35a": "assets/img/laminesana-03.jpg",
  "d09cb3914abcafff8a6d80259aa2c277": "assets/img/darbs-02.jpg",
  "d1580cf2d8da5eb8f03e0a48f3620955": "assets/img/darbs-06.jpg",
  "dba188bff36aa22f7e47b38d21d657ba": "assets/img/darbs-07.jpg",
  "e1c24fbe33bf759cb6923f4bb03f6b41": "assets/img/laminesana-02.jpg",
  "e6ec4892bfea500759da05d328eb0362": "assets/img/ligava.jpg",
  "ecd2d85425cde94d0aab45f41105cbff": "assets/img/darbs-09.jpg",
  "f0ea058d473d1049a8ef3683bfeadb16": "assets/img/darbs-11.jpg",
  "f1884409c1f46d03824e55c6f8848516": "assets/img/darbs-03.jpg",
  "f621233c36e4a9099f452b9218d2b471": "assets/video/video-08.mp4"
};
// Supabase — rezervācijas un admin panelis (skat. README).
// Publishable atslēga ir paredzēta pārlūkam; datus aizsargā Row Level Security.
window.DC_SUPABASE_URL = "https://yqdighkicockedvglrjy.supabase.co";
window.DC_SUPABASE_KEY = "sb_publishable_uA3tKLvGBVwNyQ22F4szHA_ph1W8h4B";
window.DC_DB = (window.supabase && window.supabase.createClient)
  ? window.supabase.createClient(window.DC_SUPABASE_URL, window.DC_SUPABASE_KEY)
  : null;
