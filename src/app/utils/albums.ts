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

/** Data dell'album: quella vera (gg.mm.aaaa), altrimenti quella mostrata in Past Nights */
export function albumDate(event: ArchiveEvent): string {
  return formatDay(event.eventDay) || event.date;
}
