// Riga della lineup: tutti i campi sono facoltativi (le righe del tutto vuote non si mostrano)
export interface Lineup {
  time: string;
  act: string;
  note?: string | null;   // annotazione: info sull'artista, ecc.
}

export interface NextEvent {
  id: string;
  title: string;
  date: string;          // ISO: YYYY-MM-DDTHH:mm:ss
  time: string;
  location: string;
  address: string;
  mapsUrl?: string | null; // link della location (Instagram o Maps); se vuoto si apre la ricerca su Google Maps
  description: string;
  price?: number;         // prezzo del ticket in euro (0 = box Ticket nascosto)
  flyerUrl?: string | null; // flyer caricato dalla dashboard
  eventTypeId?: number | null; // tipologia (uso interno della dashboard, non mostrata sul sito)
  eventTypePrefix?: string | null; // prefisso della tipologia, sceglie l'animazione automatica
  theme?: SiteTheme;      // animazione del sito scelta in dashboard
  animations?: boolean;   // interruttore delle animazioni
  lineup: Lineup[];
}

// 'auto' = dalla tipologia della prossima serata (vedi AUTO_ANIMATION in event.service.ts)
export type SiteTheme = 'auto' | 'snow' | 'sakura' | 'none';

export const emptyNextEvent = (): NextEvent => ({
  id: '', title: '', date: '', time: '', location: '', address: '', description: '', price: 0, flyerUrl: null,
  eventTypeId: null, lineup: []
});

// Tipologia di serata: il prefisso coincide con quello del nome file delle foto
export interface EventType {
  id: number;
  prefix: string;          // A-Z e 0-9, maiuscolo, 2-20 caratteri
  label: string;           // nome leggibile, es. "Emo Xmas Night"
  archiveCount?: number;   // serate che la usano (solo da GET)
  photoCount?: number;     // foto che la usano (solo da GET)
}

export interface ArchiveEvent {
  id: number;
  vol: string;
  name: string;
  date: string;            // testo mostrato nel sito, es. "8 MAG"
  description: string;
  posterUrl: string;
  spotifyUrl?: string; //? non obbligatorio
  liveMusicUrl?: string; //? non obbligatorio
  eventTypeId?: number | null;
  eventTypePrefix?: string | null;
  eventTypeLabel?: string | null;
  eventDay?: string | null; // data vera della serata, YYYY-MM-DD
}

export interface EnpPhoto {
  id: number;
  url: string;
  thumbUrl?: string;       // versione piccola per le griglie (la foto intera se non c'è)
  title?: string | null;   // facoltativo
  tag?: string | null;     // facoltativo
  eventDate?: string; //? legacy, testo libero
  author?: string; //? non obbligatorio
  archiveEventId?: number | null; //? non obbligatorio
  eventVol?: string; //? non obbligatorio
  eventName?: string; //? non obbligatorio
  eventTypeId?: number | null;
  eventTypePrefix?: string | null;
  eventTypeLabel?: string | null;
  eventDay?: string | null;   // YYYY-MM-DD, dal nome file o inserita a mano
  sequence?: number | null;   // NNN del nome file
  originalName?: string | null;
}

// Risposta 201 di /photos/upload.php
export interface UploadedPhoto extends EnpPhoto {
  parsed?: boolean;      // nome file conforme
  autoLinked?: boolean;  // collegata in automatico a una serata
}

// Metadati facoltativi applicati a tutte le foto di un lotto
export interface PhotoUploadMeta {
  title?: string;
  tag?: string;
  author?: string;
  archiveEventId?: number | null;
}

export interface UploadProgress {
  done: number;
  total: number;
  current: string | null; // nome del file in invio
}

export interface UploadSummary {
  caricate: number;
  collegateAuto: number;
  nonConformi: number;
  duplicate: number;
  errori: { nome: string; motivo: string }[];
  // dettagli in più per il riepilogo in dashboard
  nomiNonConformi: string[];
  nomiDuplicati: string[];
  annullato: boolean;
}
