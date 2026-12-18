# Enp-web

Frontend Angular per **Emo Night Palermo** — sito pubblico e pannello admin per la gestione dell'evento.
Online su [emonightpalermo.it](https://emonightpalermo.it). Design e sviluppo: **PillsInPieces**.

Progetto companion: [enp-backend](https://github.com/Adriano-Rotondo-dev/enp-backend/blob/main/README.md)

> **Licenza:** codice pubblicato solo in lettura, tutti i diritti riservati. Vedi [LICENSE](LICENSE).

---

## Stack

- Angular 21 (Standalone Components, Signals, zoneless)
- Tailwind CSS 4 (+ `tw-animate-css`)
- Vitest per i test (`npx ng test --watch=false`)
- TypeScript strict
- Sito statico su Vercel (niente SSR)

---

## Struttura cartelle

```
src/app/
├── components/
│   ├── backstage/          # Pagina login admin
│   ├── contacts/           # Pagina contatti — socials, business & booking, FAQ
│   ├── footer/             # Footer globale
│   ├── home/               # Home page con countdown e carousel
│   ├── event-view/         # Vista del prossimo evento: pagina Next Night e anteprima in dashboard
│   ├── instagram-icon/     # Icona Instagram riusata nelle pagine
│   ├── loader/             # Loader "Amp Pulse" (pagine, immagini, salvataggi)
│   ├── navbar/             # Navbar globale
│   ├── not-found/          # Pagina 404
│   ├── progress-bar/       # Barra di avanzamento della dashboard (caricamento, Edit, eliminazione)
│   └── toast/              # Componente toast notifiche
├── auth-guard.ts           # Protezione route dashboard
├── interceptors/
│   └── auth.interceptor.ts # Aggiunge il JWT alle richieste; con un 401 riporta al login
├── models/
│   └── event.model.ts      # Interfacce TypeScript
├── pages/
│   ├── archivio-eventi/    # Pagina pubblica eventi passati
│   ├── archivio-foto/      # Galleria pubblica ad album: copertine (album-card.ts), pagina album e lightbox
│   ├── chi-siamo/          # Pagina crew
│   ├── dashboard/          # Pannello admin (lazy loaded, auth guard): cornice + una scheda per file
│   │                       #   dashboard-evento / dashboard-programmazione / dashboard-archivio / dashboard-foto
│   │                       #   dashboard-header (titolo e azioni) e archive-form (modulo serata) sono condivisi
│   ├── privacy-policy/     # Pagina /legal
│   └── prossimo-evento/    # Pagina dettaglio prossimo evento
├── services/
│   ├── auth.service.ts     # Login, logout, gestione JWT
│   ├── event.service.ts    # Tutti i dati dell'app (segnali centrali)
│   └── toast.service.ts    # Gestione notifiche toast
└── utils/
    ├── albums.ts           # Album per serata e indirizzi leggibili (albumSlug, photoSlug, albumDate)
    ├── links.ts            # Link fissi (Instagram)
    ├── photo-filename.ts   # Regole del nome file PREFISSO-GGMMAAAA-NNN (identiche al backend)
    └── thumbnail.ts        # Miniatura JPG creata nel browser prima del caricamento
```

---

## Setup locale

### Requisiti
- Node.js 20+
- npm 10

### Installazione

```bash
npm install
ng serve
```

L'app gira su `http://localhost:4200`.

### Test

```bash
npx ng test --watch=false
```

128 test (Vitest), uno o più file `.spec.ts` accanto a ogni componente.

### Connessione al backend

In `src/environments/environment.ts`:
```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost/enp-backend/public'
};
```

In produzione si usa `src/environments/environment.prod.ts`:
```typescript
export const environment = {
  production: true,
  apiUrl: 'https://enpback.altervista.org/backend/public'
};
```

---

## Route

| Path | Componente | Guard |
|------|-----------|-------|
| `/` | HomeComponent | — |
| `/prossimo-evento` | ProssimoEventoComponent | — |
| `/archivio-eventi` | ArchivioEventiComponent | — |
| `/archivio-foto` | ArchivioFotoComponent | — |
| `/archivio-foto/:album` | ArchivioFotoComponent (album della serata) | — |
| `/chi-siamo` | ChiSiamoComponent | — |
| `/contact-us` | ContactsComponent | — |
| `/legal` | PrivacyPolicyComponent | — |
| `/backstage` | BackstageComponent | — |
| `/backstage/m4N4g3_eNP-v1_01_01_d4shB04Rd_` | DashboardComponent | authGuard |
| `/404` | NotFoundComponent | — |
| `/**` | redirect → `/404` | — |

La dashboard è lazy loaded con `loadComponent`. Ogni route ha il suo `title`; quelle con `data: { noindex: true }` (staff, privacy, 404) non vengono indicizzate.

**Indirizzi della galleria** (`utils/albums.ts`), senza id del database:
- album: titolo tutto unito, minuscolo, senza accenti e simboli, più `_gg_mm_aaaa` → `/archivio-foto/emoxmasnightnumetaledition_11_12_2026`. Senza data vera resta l'id (`_21`). Se cambiano titolo o data della serata, cambia anche l'indirizzo;
- foto: `?foto=` con i primi 8 caratteri del nome casuale del file → `?foto=5b5b2384`;
- i vecchi link (`/archivio-foto/21`, `?eventId=21`) aprono l'album e l'indirizzo si corregge da solo.

**Scroll:** cambiando pagina si torna in cima; se cambia solo `?foto=` (apertura o chiusura di una foto) la pagina resta dov'è (`app.ts`).

---

## Modelli

```typescript
interface NextEvent {
  id: string;
  title: string;
  date: string;                 // ISO: YYYY-MM-DDTHH:mm:ss
  time: string;                 // facoltativo
  location: string;             // facoltativa
  address: string;
  mapsUrl?: string | null;      // Link location (Instagram o Maps)
  description: string;
  price?: number;               // 0 = box Ticket nascosto
  flyerUrl?: string | null;
  eventTypeId?: number | null;  // Tipologia, solo uso interno
  lineup: Lineup[];
}

interface Lineup {              // Tutti i campi sono facoltativi
  time: string;
  act: string;
  note?: string | null;
}

interface ArchiveEvent {
  id: number;
  vol: string;
  name: string;
  date: string;                 // Data mostrata, es. "8 MAG"
  eventDay?: string | null;     // Data vera, YYYY-MM-DD
  eventTypeId?: number | null;
  description: string;
  posterUrl: string;
  spotifyUrl?: string;
  liveMusicUrl?: string;
}

interface EnpPhoto {
  id: number;
  url: string;
  thumbUrl?: string;            // Miniatura; la foto intera se manca
  title?: string | null;
  tag?: string | null;
  author?: string;
  archiveEventId?: number | null;  // FK verso archive_events
  eventTypeId?: number | null;     // Dal prefisso del nome file
  eventDay?: string | null;        // Dalla data del nome file
  sequence?: number | null;
  originalName?: string | null;
}
```

L'elenco completo, con `EventType` e i tipi del caricamento foto, è in `src/app/models/event.model.ts`.

---

## Componenti pubblici

### `HomeComponent`
Pagina principale. Mostra countdown al prossimo evento, carousel foto e link alle sezioni. Mentre l'evento si carica compare il loader piccolo.

Il countdown arriva all'orario di inizio (a mezzanotte se l'orario manca). Location e descrizione vuote non compaiono. Senza un evento in programma si legge "Stay tuned".

### `ProssimoEventoComponent`
Dettaglio del prossimo evento: titolo, flyer, data, orario, location, ticket, lineup e descrizione. I campi facoltativi vuoti non compaiono; senza righe di lineup si legge "Line up in arrivo". Il box Location apre `mapsUrl` o, se manca, la ricerca su Google Maps.

La vista è `EventViewComponent` (`app-event-view`), la stessa usata dalla dashboard per l'anteprima dal vivo.

### `ArchivioEventiComponent`
Lista di tutte le serate passate, dalla più recente; quelle senza "Data Serata" stanno in fondo. Sopra ogni poster resta il loader finché l'immagine non è arrivata. Per ogni evento mostra tre bottoni condizionali:
- **Gallery** — sempre visibile, naviga all'album `/archivio-foto/{albumSlug}`
- **Setlist** — visibile solo se `spotifyUrl` è presente, apre Spotify in nuova tab
- **Live Music** — visibile solo se `liveMusicUrl` è presente, apre Instagram in nuova tab

### `ArchivioFotoComponent`
Galleria ad album: un album per serata (titolo + data), dalla più recente, costruito con `photoAlbums()` in `utils/albums.ts`. Sul sito si vedono solo gli album con foto; le foto senza serata non compaiono. Non ci sono filtri pubblici.

**Copertina (`AlbumCardComponent`, `album-card.ts`):** volume, numero di foto, titolo e data sempre visibili. In bianco e nero; al passaggio del mouse si colora, si ingrandisce un poco e compare la linea viola. Dopo 2 secondi scorre tra le prime 5 foto (non parte con "riduci movimento").

**Pagina album (`/archivio-foto/:album`):** titolo, data e foto della serata, 48 per volta (`PHOTO_PAGE_SIZE`) con "[ Mostra altre — X di N ]". Sopra ogni foto resta il loader finché l'immagine non è arrivata. Un album ancora senza foto (aperto da Past Nights) mostra l'icona animata con "Foto in arrivo!" e il link a Instagram; un indirizzo che non corrisponde a nessuna serata mostra "Album non trovato".

**Lightbox:**
- `<dialog>` nativo: si apre con click o Invio, frecce per scorrere, Esc o click fuori per chiudere
- Mostra la foto intera e il nome del fotografo, se presente; la griglia usa invece le miniature (`thumbUrl`)
- Navigazione prev/next in cerchio tra le foto dell'album
- Cambiando foto, quella vecchia si nasconde subito e compare il loader piccolo finché la nuova non è arrivata (anche in caso di errore il loader sparisce)
- Precarica in silenzio la foto precedente e la successiva, così le frecce sono quasi sempre istantanee. *Se Altervista desse problemi di traffico, è la prima cosa da togliere (`preloadNeighbours` in `archivio-foto.ts`).*
- L'indirizzo segue la foto aperta (`?foto=…`, senza aggiungere voci alla cronologia): il link si può mandare e apre direttamente quella foto, anche se è oltre "Mostra altre"
- **Condividi** (icona di condivisione): sul telefono apre il menu nativo, sul PC copia il link e mostra "Link copiato". L'anteprima su WhatsApp resta quella generale del sito (`og-image.jpg`)
- Pulsante di download: `photos/download.php` restituisce un JPG con nome casuale (il backend converte WebP/PNG una sola volta e poi riusa la copia)

### `ContactsComponent`
Pagina contatti con tre sezioni:
- **Socials** — link a Instagram, TikTok, WhatsApp (Telegram nascosto finché non c'è il link)
- **Business & Booking** — copia email con feedback visivo
- **FAQ** — domande frequenti con accordion nativo HTML `<details>`

### `ChiSiamoComponent`
Pagina crew — contenuto statico.

### `BackstageComponent`
Form di login admin con username e password (account separati nella tabella `admins`). Redirige alla dashboard dopo l'autenticazione; dopo troppi tentativi falliti il backend risponde 429.

### `NotFoundComponent`
Pagina 404 con link alla home.

### `LoaderComponent` (`app-loader`)
Loader "Amp Pulse": l'icona emo (`public/emo-boy-loader.webp`, 2,4 KB) pulsa con onde viola.
- `label` — testo sotto l'icona, es. `label="Caricamento galleria"`
- `size` — `'lg'` per le pagine (con la scritta SOUNDCHECK...), `'sm'` per riquadri e immagini
- `overlay` — copre con un velo scuro il riquadro che lo contiene (che deve avere `position: relative`)

Rispetta "riduci movimento" del sistema operativo.

---

## Dashboard admin

Accessibile solo dopo login su `/backstage`. Il path della dashboard è offuscato.

`DashboardComponent` è solo la cornice (menu, schede, logout). Ogni scheda è un componente a sé, sempre montato e solo nascosto quando non è attivo: cambiando scheda non si perdono file in caricamento, filtri e moduli. Le classi dei campi (`enp-input`, `enp-label`…) sono definite in `src/styles.css`.

Durante un salvataggio, solo il riquadro interessato viene coperto da `<app-loader overlay>` con "// Salvataggio"; alla risposta il velo sparisce e il dato aggiornato è già visibile. Il caricamento delle foto a lotti usa invece la sua barra di avanzamento.

### `[01] Prossimo Evento` (`dashboard-evento`)
Titolo, tipologia, data, orario, ticket, location con link, flyer (max 5 MB), lineup con note e descrizione. A lato c'è l'anteprima dal vivo della pagina Next Night. Per salvare servono solo titolo e data, che non può essere già passata.

- Il modulo lavora su una copia: il sito cambia solo dopo `UPDATE_STAGE_INFO`.
- **Svuota info** toglie l'evento dal sito.
- **A serata conclusa** (dalle 6:00 del giorno dopo) il backend sposta da solo l'evento in Past Nights, alla prima visita, con il volume successivo e il flyer come poster.

### Programmazione eventi (`dashboard-programmazione`)
Si apre dalla scheda 01. Contiene fino a 10 serate in preparazione, visibili solo in dashboard e senza campi obbligatori. Usa lo stesso modulo del Prossimo Evento.

**Rendi Prossimo Evento** pubblica subito la serata (servono titolo e data); se sul sito c'è già un evento in programma, quello torna in programmazione.

### `[02] Gestione Archivio` (`dashboard-archivio`)
- Le serate concluse arrivano da sole; "Aggiungi manualmente" apre il modulo per quelle mancanti. Se il volume è vuoto si usa il successivo.
- Serate: volume, nome, tipologia, data vera, data mostrata, descrizione, poster (max 5 MB), Spotify e Live Music in modifica.
- Salvando una serata, le foto con stessa tipologia e stessa data si collegano da sole.
- Riquadro **Tipologie evento**: aggiunta, rinomina, eliminazione (solo se non in uso).

### `[03] Archivio Foto` (`dashboard-foto`)
- "Carica file" e "Carica cartella", con anteprima: conforme, già caricata, oltre 5 MB, serata collegata.
- Invio un file alla volta con barra di avanzamento, STOP e riepilogo.
- Per ogni foto il browser crea una miniatura JPG (lato lungo 1000 px) e la invia insieme all'originale.
- Gestione ad album: prima "Foto non collegate", poi un album per serata (spenti quelli vuoti), in fondo "Tutte le foto" con i filtri Tipologia e Data. Blocchi da 48, modifica ed eliminazione.
- Selezione: casella su ogni foto, "Seleziona tutto" (tutte le foto dell'album, anche quelle non ancora mostrate), "Annulla selezione".
- **Edit (N):** sposta le foto selezionate in un'altra serata, o le scollega con "Nessuna serata". Se a una foto mancano tipologia o data, prende quelle della nuova serata.
- **Elimina selezionate (N):** elimina le foto selezionate.
- Edit ed Elimina lavorano una foto alla volta (`photos/update.php` / `photos/delete.php`) con `app-progress-bar` (viola per Edit, rossa per Elimina) e STOP; al primo errore si fermano e le foto rimaste restano selezionate.

---

## Servizi

### `EventService`
Unica sorgente di verità per tutti i dati dell'app. Espone segnali centrali:

`nextEvent`, `plannedEvents`, `archiveEvents`, `photos`, `eventTypes`, con lo stato di caricamento in `nextEventStatus`, `archiveStatus` e `photosStatus` (`loading` / `ready` / `unavailable`).

Tutti i componenti leggono da questi segnali. Non ci sono dati finti: se il backend non risponde, le pagine mostrano "Stay Tuned" o "momentaneamente non disponibile".

Metodi principali:

| Metodo | Descrizione |
|--------|-------------|
| `loadNextEvent()` | Carica prossimo evento |
| `updateNextEvent()` | Aggiorna evento e lineup |
| `clearNextEvent()` | Svuota il prossimo evento ("Svuota info") |
| `updateEventFlyer()` | Carica il flyer del prossimo evento |
| `loadPlannedEvents()` | Carica gli eventi in programmazione |
| `savePlannedEvent()` | Crea o aggiorna una serata in programmazione |
| `promotePlannedEvent()` | Rende Prossimo Evento una serata programmata |
| `deletePlannedEvent()` | Elimina una serata programmata |
| `loadArchiveEvents()` | Carica storico serate |
| `addToArchive()` | Aggiunge serata con upload poster |
| `updateArchiveEvent()` | Aggiorna serata inclusi spotifyUrl e liveMusicUrl |
| `deleteArchiveEvent()` | Elimina serata |
| `loadEventTypes()` / `addEventType()` / `updateEventType()` / `deleteEventType()` | Tipologie evento |
| `loadPhotos()` | Carica foto con JOIN archive_events |
| `uploadPhoto()` | Carica foto e miniatura |
| `uploadPhotos()` / `cancelUpload()` | Caricamento a lotti, un file alla volta, e STOP |
| `photoDownloadUrl()` | Indirizzo di download JPG di una foto |
| `updatePhoto()` | Aggiorna metadati + archive_event_id |
| `deletePhoto()` | Elimina foto |

### `AuthService`
Gestisce login, logout e stato autenticazione.

- Token JWT salvato in `sessionStorage` sotto la chiave `enp_token`
- `isAuthenticated()` decodifica il payload lato client e verifica la scadenza
- `logout()` rimuove il token e redirige a `/backstage`

### `ToastService`
Notifiche globali in sostituzione degli `alert()` nativi. Toast bottom-right con auto-dismiss dopo 3 secondi.

```typescript
this.toast.success('Operazione completata');
this.toast.error('Qualcosa è andato storto');
this.toast.info('Messaggio informativo');
this.toast.apiError(err, 'Salvataggio non riuscito'); // usa il messaggio del backend, se c'è
```

---

## Autenticazione e sicurezza

`authInterceptor` aggiunge automaticamente `Authorization: Bearer <token>` a tutte le richieste HTTP quando il token è presente. Se il backend risponde 401 (token scaduto o non valido), fa logout e torna a `/backstage` con l'avviso "Sessione scaduta".

`authGuard` protegge la route della dashboard — redirige su `/backstage` se non autenticato.

Il path della dashboard è offuscato per ridurre la superficie di attacco da bot e scanner automatici.

---

## Build produzione

```bash
ng build --configuration production
```

L'output viene generato in `dist/enp-web/browser`, che Vercel pubblica come sito statico (`vercel.json`: rewrite verso `index.html`, header di sicurezza e CSP con `script-src 'self'`). La prima immagine LCP usa `loading="eager"`, le successive `loading="lazy"`.

**Primo avvio senza lampi:**
- `angular.json` → `optimization.styles.inlineCritical: false`: il CSS (circa 9 KB compressi) si carica prima di disegnare la pagina, invece che in modo asincrono.
- `src/index.html` contiene dentro `<app-root>` un loader con stile incorporato, visibile prima di CSS e JavaScript; Angular lo sostituisce quando la pagina è pronta.
- Il font del logo (`public/fonts/AnotherDangerSlanted.otf`) e l'icona del loader sono precaricati con `<link rel="preload">`.

Le build locali vanno fuori dalla repo: `npx ng build --output-path <cartella esterna>`.

**Link condivisi:** `public/og-image.jpg` (1200×630) è l'anteprima sui social, uguale per tutte le pagine: WhatsApp e simili leggono solo `index.html`, senza eseguire JavaScript.

**Dominio:** il dominio primario è `emonightpalermo.it`; `www.emonightpalermo.it` fa redirect 308 verso di esso (impostato in Vercel → Domains, non in `vercel.json`). Canonical, `og:url` e sitemap usano l'apex.

---

## Privacy e dati personali

L'informativa completa (art. 13 GDPR) è nella pagina `/legal` (`pages/privacy-policy`). **Da completare:** i dati identificativi del titolare del trattamento (commento `TODO titolare` nel template).

In sintesi:
- nessun form, cookie, `localStorage` o contenuto incorporato di terzi nelle pagine pubbliche; i font sono ospitati sul sito;
- statistiche con Vercel Web Analytics (`@vercel/analytics`), aggregate e senza cookie;
- le foto delle serate ritraggono persone e sono scaricabili: chi compare può chiederne la rimozione all'email del sito;
- l'area staff (non citata in /legal perché riguarda solo lo staff) usa `sessionStorage` per il token; il backend conserva per 15 minuti l'hash degli IP dei tentativi di login falliti.

---

## Licenza e crediti

- **Codice:** © 2024–2026 Adriano Rotondo (PillsInPieces), tutti i diritti riservati. La repo è pubblica solo per la consultazione: copiare o riusare il codice richiede un permesso scritto. Testo completo in [LICENSE](LICENSE).
- **Contenuti:** nome, logo, poster e foto di Emo Night Palermo appartengono ai rispettivi titolari (staff, grafico, fotografo) e non sono coperti da alcun permesso di riuso. Nel sito: "© 2024–2026 Emo Night Palermo" nel footer e nel menu da telefono.
- **Font `AnotherDangerSlanted`:** **da verificare** la licenza per uso commerciale sul web e per la presenza del file in una repo pubblica.
