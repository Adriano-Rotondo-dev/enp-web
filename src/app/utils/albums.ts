import { ArchiveEvent, EnpPhoto } from '../models/event.model';
import { formatDay } from './photo-filename';

// Album = serata di Past Nights con le sue foto. Le foto senza serata non sono in nessun album.
export interface PhotoAlbum {
  event: ArchiveEvent;
  photos: EnpPhoto[];
}

/** Un album per serata, nell'ordine dell'archivio (dalla più recente); le foto restano nell'ordine ricevuto */
export function photoAlbums(events: ArchiveEvent[], photos: EnpPhoto[]): PhotoAlbum[] {
  const byEvent = new Map<number, EnpPhoto[]>();
  for (const photo of photos) {
    if (photo.archiveEventId == null) continue;
    const list = byEvent.get(photo.archiveEventId);
    if (list) list.push(photo);
    else byEvent.set(photo.archiveEventId, [photo]);
  }
  return events.map(event => ({ event, photos: byEvent.get(event.id) ?? [] }));
}

/** Indirizzo dell'album: titolo tutto unito + _gg_mm_aaaa, es. emoxmasnightnumetaledition_11_12_2026 */
export function albumSlug(event: ArchiveEvent): string {
  const title = (event.name || 'serata').normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '') || 'serata';
  const [y, m, d] = (event.eventDay ?? '').split('-');
  // senza data vera resta l'id, così l'indirizzo non si ripete
  return d ? `${title}_${d}_${m}_${y}` : `${title}_${event.id}`;
}

/** Indirizzo della foto: 8 caratteri del nome casuale del file (photo_9e2e82ce….jpg → 9e2e82ce) */
export function photoSlug(photo: EnpPhoto): string {
  return (photo.url.split('/').pop() ?? '').replace(/^photo_/, '').slice(0, 8);
}

/** Data dell'album: quella vera (gg.mm.aaaa), altrimenti quella mostrata in Past Nights */
export function albumDate(event: ArchiveEvent): string {
  return formatDay(event.eventDay) || event.date;
}
