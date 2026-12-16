import { Component, inject, signal, computed } from '@angular/core';
import { EMPTY, Observable, catchError, concatMap, defer, from, tap } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { EventService } from '../../services/event.service';
import { ToastService } from '../../services/toast.service';
import { ArchiveEvent, EnpPhoto, PhotoUploadMeta, UploadSummary } from '../../models/event.model';
import {
  PHOTO_PAGE_SIZE, ParsedPhotoName, findArchiveMatch, formatDay, hasPhotoExtension, parsePhotoFileName, photoBaseName,
  photoDisplayTitle
} from '../../utils/photo-filename';
import { albumDate, photoAlbums } from '../../utils/albums';
import { LoaderComponent } from '../../components/loader/loader';
import { ProgressBarComponent } from '../../components/progress-bar/progress-bar';
import { DashboardHeaderComponent } from './dashboard-header';

// riga dell'anteprima prima dell'invio
export interface UploadPreviewRow {
  key: string;
  file: File;
  name: string;
  parsed: ParsedPhotoName;
  serata: ArchiveEvent | null;   // serata a cui verrà collegata
  serataNote: string;            // spiegazione quando non c'è collegamento
  giaCaricata: boolean;          // conforme e già presente sul server (sarà un 409)
  troppoGrande: boolean;         // oltre 5 MB: il backend risponde 413
}

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // limite del backend

// chiave univoca di un file scelto (dalla cartella conta anche il percorso)
function fileKey(file: File): string {
  return `${(file as any).webkitRelativePath || file.name}|${file.size}|${file.lastModified}`;
}

// Scheda 03 della dashboard: caricamento e gestione delle foto
@Component({
  selector: 'app-dashboard-foto',
  imports: [FormsModule, LoaderComponent, DashboardHeaderComponent, ProgressBarComponent],
  templateUrl: './dashboard-foto.html'
})
export class DashboardFotoComponent {
  private eventService = inject(EventService);
  private toast = inject(ToastService);

  formatDay = formatDay;
  photoTitle = photoDisplayTitle;
  isSaving = signal(false);

  archiveEvents = this.eventService.archiveEvents;
  eventTypes = this.eventService.eventTypes;

  // --- Caricamento ---
  photos = this.eventService.photos;
  uploadMeta = signal<PhotoUploadMeta>({ title: '', tag: '', author: '', archiveEventId: null });
  pendingFiles = signal<File[]>([]);
  isUploading = signal(false);
  uploadProgress = this.eventService.uploadProgress;
  uploadSummary = signal<UploadSummary | null>(null);
  skippedFiles = signal(0); // file scartati dalla cartella perché non sono immagini

  private originalNames = computed(() =>
    new Set(this.photos().map(p => p.originalName?.toLowerCase()).filter(Boolean))
  );

  uploadPreview = computed<UploadPreviewRow[]>(() => {
    const types = this.eventTypes();
    const events = this.archiveEvents();
    const chosenId = this.uploadMeta().archiveEventId;
    const chosen = chosenId != null ? events.find(e => e.id === chosenId) ?? null : null;
    const known = this.originalNames();

    return this.pendingFiles().map(file => {
      const parsed = parsePhotoFileName(file.name, types);
      let serata: ArchiveEvent | null = null;
      let serataNote = '';
      if (chosen) {
        serata = chosen;
        serataNote = 'scelta a mano';
      } else if (parsed.conforme) {
        const { match, count } = findArchiveMatch(parsed.eventType!.id, parsed.eventDay, events);
        serata = match;
        serataNote = match ? 'automatica' : count > 1 ? `${count} serate quel giorno: nessun collegamento` : 'nessuna serata quel giorno';
      } else {
        serataNote = 'da collegare a mano';
      }
      return {
        key: fileKey(file),
        file,
        name: file.name,
        parsed,
        serata,
        serataNote,
        giaCaricata: parsed.conforme && known.has(photoBaseName(file.name).toLowerCase()),
        troppoGrande: file.size > MAX_PHOTO_BYTES
      };
    });
  });

  uploadPreviewStats = computed(() => {
    const rows = this.uploadPreview();
    return {
      totale: rows.length,
      conformi: rows.filter(r => r.parsed.conforme).length,
      collegate: rows.filter(r => r.serata).length,
      giaCaricate: rows.filter(r => r.giaCaricata).length,
      troppoGrandi: rows.filter(r => r.troppoGrande).length
    };
  });

  // file che verranno davvero inviati: i già caricati (sarebbero un 409) si saltano
  filesToSend = computed(() => this.uploadPreview().filter(r => !r.giaCaricata).map(r => r.file));

  // --- Gestione ---
  // album aperto: id della serata, le foto senza serata o tutte (con i filtri); null = griglia degli album
  openAlbum = signal<number | 'non-collegate' | 'tutte' | null>(null);
  albums = computed(() => photoAlbums(this.archiveEvents(), this.photos()));
  openEvent = computed(() => this.archiveEvents().find(e => e.id === this.openAlbum()) ?? null);
  albumDate = albumDate;
  filterTypeId = signal<number | null>(null);
  filterDay = signal('');
  visibleCount = signal(PHOTO_PAGE_SIZE);
  editingPhoto = signal<EnpPhoto | null>(null);

  unlinkedCount = computed(() => this.photos().filter(p => p.archiveEventId == null).length);

  // foto dell'album aperto; tipologia e data filtrano solo in "Tutte le foto"
  filteredPhotos = computed(() => {
    const album = this.openAlbum();
    if (album === null) return [];
    if (album === 'non-collegate') return this.photos().filter(p => p.archiveEventId == null);
    if (album !== 'tutte') return this.photos().filter(p => p.archiveEventId === album);
    let list = this.photos();
    const typeId = this.filterTypeId();
    if (typeId != null) list = list.filter(p => p.eventTypeId === typeId);
    const day = this.filterDay();
    if (day) list = list.filter(p => p.eventDay === day);
    return list;
  });

  visiblePhotos = computed(() => this.filteredPhotos().slice(0, this.visibleCount()));

  hasPhotoFilters = computed(() =>
    this.filterTypeId() != null || !!this.filterDay()
  );

  // --- CARICAMENTO ---

  onPhotoFilesSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = ''; // permette di riscegliere gli stessi file
    this.addPendingFiles(files);
  }

  addPendingFiles(files: File[]) {
    const images = files.filter(f => hasPhotoExtension(f.name));
    const skipped = files.length - images.length;
    this.skippedFiles.set(skipped);
    if (skipped > 0) {
      this.toast.info(`${skipped} file ignorati: si caricano solo jpg, jpeg, jfif, png e webp`);
    }
    if (!images.length) return;
    this.uploadSummary.set(null);
    this.pendingFiles.update(current => {
      const keys = new Set(current.map(fileKey));
      return [...current, ...images.filter(f => !keys.has(fileKey(f)))];
    });
  }

  removePendingFile(key: string) {
    this.pendingFiles.update(files => files.filter(f => fileKey(f) !== key));
  }

  clearPendingFiles() {
    this.pendingFiles.set([]);
    this.skippedFiles.set(0);
  }

  startUpload() {
    if (!this.pendingFiles().length) {
      this.toast.error('Seleziona dei file o una cartella');
      return;
    }
    const files = this.filesToSend();
    const skipped = this.uploadPreview().filter(r => r.giaCaricata).map(r => r.name);
    if (!files.length) {
      this.toast.error('Tutti i file sono già caricati');
      return;
    }
    this.isUploading.set(true);
    this.uploadSummary.set(null);
    this.eventService.uploadPhotos(files, this.uploadMeta()).subscribe({
      next: (summary) => {
        // i già caricati saltati contano come duplicati nel riepilogo
        summary.duplicate += skipped.length;
        summary.nomiDuplicati.push(...skipped);
        this.isUploading.set(false);
        this.uploadSummary.set(summary);
        this.clearPendingFiles();
        const ko = summary.errori.length;
        const msg = `${summary.caricate} foto caricate` +
          (summary.duplicate ? ` · ${summary.duplicate} già presenti` : '') +
          (ko ? ` · ${ko} errori` : '');
        if (ko || summary.annullato) this.toast.error(msg); else this.toast.success(msg);
        // conteggi delle tipologie e nomi delle serate aggiornati
        this.eventService.loadEventTypes().subscribe();
        if (summary.caricate) this.eventService.loadPhotos().subscribe();
      },
      error: () => {
        this.isUploading.set(false);
        this.toast.error('Upload non riuscito');
      }
    });
  }

  cancelUpload() {
    this.eventService.cancelUpload();
    this.toast.info('Il caricamento si ferma dopo il file in corso');
  }

  // --- GESTIONE ---

  openPhotoAlbum(album: number | 'non-collegate' | 'tutte' | null) {
    this.openAlbum.set(album);
    this.editingPhoto.set(null);
    this.moveTo.set(undefined);
    this.resetPhotoFilters();
  }

  setPhotoFilter(kind: 'type' | 'day', value: any) {
    if (kind === 'type') this.filterTypeId.set(value ?? null);
    if (kind === 'day') this.filterDay.set(value ?? '');
    this.visibleCount.set(PHOTO_PAGE_SIZE);
    this.selected.set(new Set()); // niente foto selezionate rimaste nascoste dal filtro
  }

  resetPhotoFilters() {
    this.filterTypeId.set(null);
    this.filterDay.set('');
    this.visibleCount.set(PHOTO_PAGE_SIZE);
    this.selected.set(new Set());
  }

  // --- SELEZIONE ---
  selected = signal(new Set<number>());
  // "Seleziona tutto" prende tutte le foto dell'album, anche quelle non ancora mostrate
  allSelected = computed(() => {
    const list = this.filteredPhotos();
    return list.length > 0 && list.every(p => this.selected().has(p.id));
  });
  // operazione in corso sulle foto selezionate (eliminazione o cambio serata)
  bulk = signal<{ text: string; color: 'purple' | 'red'; done: number; total: number } | null>(null);
  private stopBulk = false;
  // serata scelta per "Collega": undefined = non ancora scelta, null = nessuna serata
  moveTo = signal<number | null | undefined>(undefined);

  toggleSelected(id: number) {
    if (this.selected().has(id)) this.unselect(id);
    else this.selected.update(ids => new Set(ids).add(id));
  }

  private unselect(id: number) {
    this.selected.update(ids => { const next = new Set(ids); next.delete(id); return next; });
  }

  clearSelection() {
    this.selected.set(new Set());
  }

  toggleSelectAll() {
    this.selected.set(this.allSelected() ? new Set() : new Set(this.filteredPhotos().map(p => p.id)));
  }

  deleteSelected() {
    const n = this.selected().size;
    if (!n || !confirm(`Eliminare definitivamente ${n} foto? Non si può annullare.`)) return;
    this.runOnSelected('Eliminazione', 'red', 'eliminate', 'Eliminazione non riuscita', p => this.eventService.deletePhoto(p.id));
  }

  // cambia la serata collegata a tutte le foto selezionate (null = nessuna serata)
  moveSelected() {
    const eventId = this.moveTo();
    if (eventId === undefined) return;
    this.runOnSelected('Collegamento', 'purple', 'aggiornate', 'Collegamento non riuscito',
      p => this.eventService.updatePhoto(this.withEvent(p, eventId)), () => this.eventService.loadPhotos().subscribe());
  }

  // una foto alla volta con le chiamate già esistenti; al primo errore o con STOP si ferma
  private runOnSelected(
    text: string, color: 'purple' | 'red', doneWord: string, errorMsg: string,
    action: (photo: EnpPhoto) => Observable<unknown>, after?: () => void
  ) {
    const list = this.photos().filter(p => this.selected().has(p.id));
    if (!list.length || this.bulk()) return;
    this.stopBulk = false;
    this.bulk.set({ text, color, done: 0, total: list.length });
    let failed = false;
    from(list).pipe(
      concatMap(photo => defer(() => this.stopBulk || failed ? EMPTY : action(photo)).pipe(
        tap(() => {
          this.bulk.update(b => b && { ...b, done: b.done + 1 });
          this.unselect(photo.id);
        }),
        catchError(err => {
          failed = true;
          this.toast.apiError(err, errorMsg);
          return EMPTY;
        })
      ))
    ).subscribe({
      complete: () => {
        const done = this.bulk()?.done ?? 0;
        this.bulk.set(null);
        if (!failed) this.toast.success(`${done} foto ${doneWord}${this.stopBulk ? ' (interrotto)' : ''}`);
        this.eventService.loadEventTypes().subscribe(); // conteggi delle tipologie
        after?.();
      }
    });
  }

  stopBulkAction() {
    this.stopBulk = true;
  }

  showMorePhotos() {
    this.visibleCount.update(n => n + PHOTO_PAGE_SIZE);
  }

  startEditPhoto(photo: EnpPhoto) {
    this.editingPhoto.set({
      ...photo,
      title: photo.title ?? '',
      tag: photo.tag ?? '',
      eventTypeId: photo.eventTypeId ?? null,
      eventDay: photo.eventDay ?? ''
    });
  }

  // scegliendo una serata, tipologia e data vuote si completano con quelle della serata
  onEditPhotoEventChange(eventId: number | null) {
    this.editingPhoto.update(p => p && this.withEvent(p, eventId));
  }

  private withEvent(photo: EnpPhoto, eventId: number | null): EnpPhoto {
    const next: EnpPhoto = { ...photo, archiveEventId: eventId };
    const serata = this.archiveEvents().find(e => e.id === eventId);
    if (serata) {
      if (next.eventTypeId == null && serata.eventTypeId != null) next.eventTypeId = serata.eventTypeId;
      if (!next.eventDay && serata.eventDay) next.eventDay = serata.eventDay;
    }
    return next;
  }

  cancelEditPhoto() {
    this.editingPhoto.set(null);
  }

  savePhotoEdit() {
    const photo = this.editingPhoto();
    if (!photo) return;
    this.isSaving.set(true);
    this.eventService.updatePhoto(photo).subscribe({
      next: () => {
        this.editingPhoto.set(null);
        this.isSaving.set(false);
        this.toast.success('Foto aggiornata');
        // ricarica per aggiornare VOL e nome della serata collegata
        this.eventService.loadPhotos().subscribe();
        this.eventService.loadEventTypes().subscribe();
      },
      error: (err) => {
        this.isSaving.set(false);
        this.toast.apiError(err, 'Salvataggio non riuscito');
      }
    });
  }

  deletePhoto(id: number) {
    if (!confirm('Eliminare definitivamente questa foto?')) return;
    this.eventService.deletePhoto(id).subscribe({
      next: () => {
        this.unselect(id);
        this.eventService.loadEventTypes().subscribe();
      },
      error: (err) => this.toast.apiError(err, 'Eliminazione non riuscita')
    });
  }
}
