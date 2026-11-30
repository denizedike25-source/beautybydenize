# Beauty by Denize — mājaslapa

Statiska mājaslapa Denizei, skaistumkopšanas speciālistei Tukumā: grims, frizūras, uzacu un skropstu laminēšana, sejas procedūras.

## Lapas

| Fails | Lapa |
|---|---|
| `index.html` | Sākums: video lente, pakalpojumi, rezervēšana, par Denizi, atsauksmes |
| `pakalpojumi.html` | Pakalpojumi un cenas, izbraukuma noteikumi |
| `portfolio.html` | Darbi ar filtru pēc kategorijas |
| `ligavam.html` | Bridal Morning Ritual |
| `meistarklase.html` | Make-up meistarklase |
| `par-mani.html` | Par Denizi |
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
python3 -m http.server 8000
# atver http://localhost:8000
```

## Publicēšana

- **Netlify:** Add new site → Import from GitHub → izvēlies šo krātuvi. Build command atstāj tukšu, publish directory: `/`.
- **Vercel:** Add New Project → Import šo krātuvi → Framework: Other. Build nav vajadzīgs.
- **GitHub Pages:** Settings → Pages → Branch `main`, mape `/ (root)`.

## Administrācijas paneļa parole

`admin.html` atveras ar pieteikšanās ekrānu. Parole kodā netiek glabāta, tikai tās SHA-256 nospiedums failā `js/config.js` (`window.DC_ADMIN_HASH`).

**Paroles maiņa:**
1. Izdomā jaunu paroli.
2. Iegūsti tās nospiedumu, piemēram, terminālī: `printf '%s' 'JaunāParole' | shasum -a 256`
   (vai pārlūka konsolē: `crypto.subtle.digest('SHA-256', new TextEncoder().encode('JaunāParole')).then(b => console.log([...new Uint8Array(b)].map(x => x.toString(16).padStart(2,'0')).join('')))`).
3. Ieliec iegūto rindu `js/config.js` failā `DC_ADMIN_HASH` vietā un saglabā izmaiņas GitHub.

**Svarīgi:** šī ir pārlūka pusē veidota aizsardzība. Tā paslēpj paneli no nejaušiem apmeklētājiem, bet nav īsta drošība, jo lapas kods ir publisks. Kad panelim būs īsti dati (rezervācijas, klientu tālruņi), tam vajag servera pieteikšanos, piemēram, Netlify Identity, Supabase Auth vai Netlify paroles aizsardzību visai lapai.

## Kas vēl jāizdara pirms palaišanas

**Saturs, kas jāaizpilda** (lapās iekavās `[...]`):
- Google atsauksmes un vērtējums;
- Denizes stāsts lapā „Par mani”, meistarklases programma, datums un vieta;
- frizūru pakalpojumi un cenas;
- sejas procedūru bildes.

**Funkcijas, kas šobrīd ir tikai dizains:**
- rezervācija neko nesaglabā un nesūta (brīvie laiki ir parauga laiki);
- kontaktu forma un jaunumu pierakstīšanās nekur nesūta datus;
- administrācijas panelis nav saistīts ar rezervācijām.

Lai rezervācija strādātu, vajag īstu sistēmu: datubāzi, Denizes pieteikšanos administrācijas panelī un paziņojumus (SMS/e-pasts). Vai arī var iebūvēt gatavu rezervāciju rīku.

## Cenu noteikumi rezervācijā

- Vizītēm, kas **sākas** pirms 8:00 vai no 18:00, — piemaksa +15 € (31. decembrī — tikai no 21:00).
- Izbraukums uz ballītēm un pasākumiem: +30 € + 0,40 €/km turp un atpakaļ (laminēšana un sejas procedūras — tikai studijā). Vietas izvēle parādās pēc datuma un laika izvēles.
- Attālumu no Raudas ielas 4, Tukumā, jāaprēķina sistēmai pēc klientes adreses (Google Maps). Dizainā kilometri ir tikai piemērs.
- Rezervēt var līdz 2 gadiem uz priekšu.
