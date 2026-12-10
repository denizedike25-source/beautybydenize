# Beauty by Denize — mājaslapa

Statiska mājaslapa Denizei, skaistumkopšanas speciālistei Tukumā: grims, uzacu un skropstu laminēšana, sejas procedūras.

## Lapas

| Fails | Lapa |
|---|---|
| `index.html` | Sākums: video lente, pakalpojumi, rezervēšana, par Denizi, atsauksmes |
| `pakalpojumi.html` | Pakalpojumi un cenas, izbraukuma noteikumi |
| `portfolio.html` | Darbi ar filtru pēc kategorijas |
| `ligavam.html` | Bridal Morning Ritual |
| `meistarklase.html` | Make-up meistarklase |
| `kontakti.html` | Kontakti un ziņas forma |
| `rezervacija.html` | Rezervācija 4 soļos (pakalpojums → datums un laiks → dati → apstiprinājums) |
| `admin.html` | Administrācijas paneļa **dizains** (nav saistīts ar rezervācijām, meklētājos netiek rādīts) |

## Struktūra

```
assets/img/      bildes
assets/video/    video (bez skaņas, optimizēti tīmeklim)
js/config.js     lapu un failu adreses
js/dc-runtime.js mazs JS dzinējs, kas atveido lapas (bez ārējām bibliotēkām)
```

Katra lapa satur savu saturu `<template id="dc-page">` blokā un loģiku `<script type="text/x-dc">` blokā. Kopīgā izvēlne un kājene (`dc-Header`, `dc-Footer`) ir iekļautas katrā lapā.

## Palaišana lokāli

```bash
npm run dev
# atver http://localhost:8000
```

Lokāli rezervācija strādā ar īsto datubāzi. Admin paneļa pieteikšanās saite ved uz dzīvo lapu, tāpēc admin paneli pārbaudi https://www.beautybydenize.com/admin.html.

## Publicēšana

- **Netlify:** Add new site → Import from GitHub → izvēlies šo krātuvi. Build command atstāj tukšu, publish directory: `/`.
- **Vercel:** projekts `beautybydenize` (Denizes konts) — katra izmaiņa `main` zarā automātiski parādās https://www.beautybydenize.com
- **GitHub Pages:** Settings → Pages → Branch `main`, mape `/ (root)`.

## Rezervācijas un administrācijas panelis (Supabase)

Rezervācijas glabājas Supabase projektā **beautybydenize** (organizācija „Beauty by Denize”, Denizes konts).
Savienojums ir `js/config.js` failā (`DC_SUPABASE_URL`, `DC_SUPABASE_KEY`). Publishable atslēga ir paredzēta pārlūkam; datus aizsargā Row Level Security.

Datubāzes shēma ir `supabase/schema.sql` (to var palaist atkārtoti Supabase → SQL Editor):
- `work_hours` — nedēļas darba laiks (vairs netiek izmantots — visas dienas slēgtas; rezervēt var tikai pēc `day_hours`);
- `closed_slots` — konkrētā dienā slēgti laiki;
- `day_hours` — darba laiks konkrētam datumam (var būt vairāki posmi dienā); ja dienai tas ir ielikts, nedēļas grafiks šajā dienā netiek izmantots. Ieslēdz ar `supabase/2026-12-dienu-grafiks.sql`;
- `time_off` — atvaļinājumi un brīvdienas;
- `bookings` — rezervācijas. Datubāze pati neļauj divas rezervācijas vienā laikā un ārpus darba laika;
- `admins` — e-pasti, kuriem ir piekļuve panelim (šobrīd denizedike25@gmail.com);
- `heartbeat` + `keepalive()` — Vercel Cron (`vercel.json`, `api/keepalive.js`) to izsauc katru dienu, lai bezmaksas projekts netiktu apturēts.

Klientes redz tikai aizņemtos laikus (`busy_slots`), nevis citu klientu datus.

**Pieteikšanās panelī:** `admin.html` → e-pasts un parole (strādā no jebkuras ierīces). Pirmo reizi vai aizmirstot paroli: „Izveidot vai atjaunot paroli” → saite e-pastā → jaunā parole. Paroli var mainīt sadaļā „Parole”.
Lai piekļuvi dotu vēl kādam, Supabase → Table Editor → `admins` pievieno viņa e-pastu.

## Kas vēl jāizdara pirms palaišanas

**Saturs, kas jāaizpilda** (lapās iekavās `[...]`):
- Denizes stāsts lapā „Par mani”, meistarklases programma, datums un vieta;
- sejas procedūru bildes.

**Funkcijas, kas šobrīd ir tikai dizains:**
- kontaktu forma un jaunumu pierakstīšanās nekur nesūta datus;
- paziņojumi par jaunu rezervāciju (SMS/e-pasts) vēl nav — jaunās rezervācijas redz admin panelī;
- admin paneļa iestatījumi „Laiku solis”, „Pauze”, „Rezervēt vismaz” un piemaksu summas vēl nav pieslēgti;
- ceļa izdevumi netiek aprēķināti automātiski — Denize tos aprēķina pēc adreses.

## Cenu noteikumi rezervācijā

- Vizītēm, kas **sākas** pirms 8:00 vai no 18:00, — piemaksa +15 € (31. decembrī — tikai no 21:00).
- Izbraukums uz ballītēm un pasākumiem: +30 € + 0,40 €/km turp un atpakaļ (laminēšana un sejas procedūras — tikai studijā). Vietas izvēle parādās pēc datuma un laika izvēles.
- Attālumu no Raudas ielas 4, Tukumā, Denize aprēķina pēc klientes adreses.
- Rezervēt var līdz 2 gadiem uz priekšu.

## Google kalendārs

`api/gcal.js` nolasa Denizes Google kalendāru (tikai lasa — kalendārā nekas netiek mainīts):
- rezervācijas lapā kalendāra notikumu laiki nav pieejami rezervēšanai;
- admin panelī notikumi redzami sadaļā „Rezervācijas” (statuss „Google kalendārs”), dienu grafikā un Instagram bildē tie skaitās aizņemti.
Notikumi, kas Google kalendārā atzīmēti kā „Brīvs”, netiek ņemti vērā.
Tiek ņemti tikai skaistumkopšanas pieraksti — notikumi, kuru nosaukumā vai aprakstā ir, piemēram, „make-up”, „grims”, „uzacis”, „skropstas”, „laminēšana”, „sejas”, „līgava”, „meistarklase”, „kliente”. Personīgie notikumi netiek rādīti. Vārdu sarakstu var mainīt ar Vercel mainīgo `GCAL_KEYWORDS`.

Iestatīšana: Google Calendar → Iestatījumi → kalendārs → „Integrēt kalendāru” → **Slepenā adrese iCal formātā** → nokopē.
Vercel → projekts → Settings → Environment Variables → `GOOGLE_ICS_URL` = šī adrese → Redeploy.
Vairākiem kalendāriem: katram savs mainīgais — `GOOGLE_ICS_URL`, `GOOGLE_ICS_URL_2`, `GOOGLE_ICS_URL_3`, `GOOGLE_ICS_URL_4` … Pieraksti tiek apvienoti, dublikāti rādīti vienreiz.

## Rezervāciju kopija Google kalendārā

Kad Denize admin panelī apstiprina klientes rezervāciju, datubāze (trigeris, `supabase/2026-12-gcal-pec-apstiprinasanas.sql`) izsauc `api/booking-to-gcal.js`, kas ieraksta notikumu Denizes Google kalendārā. Tikai pievienošana: admin panelis Google kalendāru nekad nemaina un nedzēš; Denizes pašas pievienotās/pārnestās rezervācijas uz Google netiek sūtītas.

Iestatīšana (vienreiz): Google Cloud → projekts → ieslēgt „Google Calendar API” → izveidot servisa kontu → atslēga (JSON).
Google kalendāra iestatījumos kalendāru kopīgot ar servisa konta e-pastu ar tiesībām „Veikt izmaiņas notikumos”.
Vercel → Environment Variables: `GOOGLE_SA_KEY` = viss JSON faila saturs, `GOOGLE_CALENDAR_ID` = kalendāra ID → Redeploy.
