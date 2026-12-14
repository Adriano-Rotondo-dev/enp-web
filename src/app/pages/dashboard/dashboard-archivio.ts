import { Component, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EventService } from '../../services/event.service';
import { ToastService } from '../../services/toast.service';
import { ArchiveEvent, EventType } from '../../models/event.model';
import { EVENT_TYPE_PREFIX_REGEX, formatDay } from '../../utils/photo-filename';
import { LoaderComponent } from '../../components/loader/loader';
import { DashboardHeaderComponent } from './dashboard-header';
import { ArchiveFormComponent } from './archive-form';

// Scheda 02 della dashboard: serate dell'archivio e tipologie evento
@Component({
  selector: 'app-dashboard-archivio',
  imports: [FormsModule, LoaderComponent, DashboardHeaderComponent, ArchiveFormComponent],
  templateUrl: './dashboard-archivio.html'
})
export class DashboardArchivioComponent {
  private eventService = inject(EventService);
  private toast = inject(ToastService);

  formatDay = formatDay;
  isSaving = signal(false); // tipologie: il modulo delle serate ha il suo

  // Serate
  archiveEvents = this.eventService.archiveEvents;
  editingArchiveEvent = signal<ArchiveEvent | null>(null);

  // il modulo di inserimento parte chiuso: di norma le serate arrivano da sole da Prossimo Evento
  showNewForm = signal(false);

  // Tipologie evento
  eventTypes = this.eventService.eventTypes;
  newTypePrefix = signal('');
  newTypeLabel = signal('');
  editingTypeId = signal<number | null>(null);
  editingTypeLabel = signal('');
  // messaggio di validazione del prefisso (null se valido o vuoto)
  newTypePrefixError = computed(() => {
    const prefix = this.newTypePrefix();
    if (!prefix) return null;
    if (!EVENT_TYPE_PREFIX_REGEX.test(prefix)) return 'Solo lettere A-Z e numeri, da 2 a 20 caratteri';
    if (this.eventTypes().some(t => t.prefix === prefix)) return 'Prefisso già esistente';
    return null;
  });
  canAddType = computed(() =>
    !!this.newTypePrefix() && !this.newTypePrefixError() &&
    !!this.newTypeLabel().trim() && this.newTypeLabel().trim().length <= 100
  );

  private saveFailed = (err: any) => {
    this.isSaving.set(false);
    this.toast.apiError(err, 'Salvataggio non riuscito');
  };

  // --- SERATE ---

  deleteArchiveEvent(id: number) {
    if (!confirm("Sei sicuro di voler eliminare questo evento dall'archivio?")) return;
    this.eventService.deleteArchiveEvent(id).subscribe({
      next: () => {
        // le foto della serata eliminata restano senza serata (FK ON DELETE SET NULL)
        this.eventService.loadPhotos().subscribe();
        this.eventService.loadEventTypes().subscribe();
      },
      error: (err) => this.toast.apiError(err, 'Eliminazione non riuscita')
    });
  }

  // --- TIPOLOGIE EVENTO ---

  onNewTypePrefix(value: string) {
    this.newTypePrefix.set((value ?? '').toUpperCase().replace(/\s+/g, ''));
  }

  typeInUse(type: EventType): boolean {
    return (type.archiveCount ?? 0) > 0 || (type.photoCount ?? 0) > 0;
  }

  addEventType() {
    if (!this.canAddType()) {
      this.toast.error(this.newTypePrefixError() ?? 'Prefisso e nome sono obbligatori');
      return;
    }
    this.isSaving.set(true);
    this.eventService.addEventType(this.newTypePrefix(), this.newTypeLabel()).subscribe({
      next: (saved) => {
        this.isSaving.set(false);
        this.newTypePrefix.set('');
        this.newTypeLabel.set('');
        this.toast.success(`Tipologia ${saved.prefix} aggiunta`);
      },
      error: this.saveFailed
    });
  }

  startEditType(type: EventType) {
    this.editingTypeId.set(type.id);
    this.editingTypeLabel.set(type.label);
  }

  saveTypeEdit() {
    const id = this.editingTypeId();
    const label = this.editingTypeLabel().trim();
    if (id == null) return;
    if (!label || label.length > 100) {
      this.toast.error('Il nome è obbligatorio (max 100 caratteri)');
      return;
    }
    this.isSaving.set(true);
    this.eventService.updateEventType(id, label).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.editingTypeId.set(null);
        this.toast.success('Tipologia aggiornata');
      },
      error: this.saveFailed
    });
  }

  deleteEventType(type: EventType) {
    if (this.typeInUse(type)) return;
    if (!confirm(`Eliminare la tipologia ${type.prefix}?`)) return;
    this.eventService.deleteEventType(type.id).subscribe({
      next: () => this.toast.success(`Tipologia ${type.prefix} eliminata`),
      error: (err) => {
        if (err?.status === 409) {
          const a = err.error?.archiveCount ?? 0;
          const f = err.error?.photoCount ?? 0;
          this.toast.error(`Tipologia in uso: ${a} serate, ${f} foto`);
          this.eventService.loadEventTypes().subscribe();
        } else {
          this.toast.apiError(err, 'Eliminazione non riuscita');
        }
      }
    });
  }
}
