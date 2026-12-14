import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EventService } from '../../services/event.service';
import { ToastService } from '../../services/toast.service';
import { ArchiveEvent } from '../../models/event.model';
import { LoaderComponent } from '../../components/loader/loader';

const emptyArchiveEvent = (): ArchiveEvent => ({
  id: 0, vol: '', name: '', date: '', description: '', posterUrl: '', eventTypeId: null, eventDay: ''
});

// Modulo di una serata di Past Nights: nuova, oppure in modifica con [event]
@Component({
  selector: 'app-archive-form',
  imports: [FormsModule, LoaderComponent],
  templateUrl: './archive-form.html'
})
export class ArchiveFormComponent implements OnInit {
  private eventService = inject(EventService);
  private toast = inject(ToastService);

  event = input<ArchiveEvent | null>(null);
  closed = output<void>(); // modifica salvata o annullata

  // i due moduli possono stare insieme nella pagina: id diversi per le etichette
  idPrefix = computed(() => this.event() ? 'edit-archive-' : 'new-archive-');
  eventTypes = this.eventService.eventTypes;
  draft = signal<ArchiveEvent>(emptyArchiveEvent());
  posterFile: File | null = null;
  isSaving = signal(false);

  // volume proposto: il più alto in archivio + 1 (stessa regola del backend); null finché l'archivio non è caricato
  private nextVol = computed(() => this.eventService.archiveStatus() === 'ready'
    ? Math.max(0, ...this.eventService.archiveEvents().map(e => this.volNumber(e.vol) ?? 0)) + 1
    : null);

  ngOnInit() {
    const event = this.event();
    if (event) this.draft.set({ ...event, eventTypeId: event.eventTypeId ?? null, eventDay: event.eventDay ?? '' });
  }

  // nel modulo si scrive solo il numero: "VOL." lo aggiunge la dashboard
  volNumber(vol: string): number | null {
    const digits = vol.match(/\d+/);
    return digits ? Number(digits[0]) : null;
  }

  volLabel(num: number | null): string {
    return num == null ? '' : `VOL. ${num}`;
  }

  onPosterSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // permette di riscegliere lo stesso file
    if (!file) return;
    this.posterFile = file;
    const reader = new FileReader();
    reader.onload = () => this.draft.update(prev => ({ ...prev, posterUrl: reader.result as string }));
    reader.readAsDataURL(file);
  }

  save() {
    const isNew = !this.event();
    const draft = this.draft();
    this.isSaving.set(true);
    const request = isNew
      // volume lasciato vuoto: quello successivo
      ? this.eventService.addToArchive({ ...draft, vol: draft.vol || this.volLabel(this.nextVol()) }, this.posterFile)
      : this.eventService.updateArchiveEvent(draft, this.posterFile);
    request.subscribe({
      next: (res) => {
        this.isSaving.set(false);
        this.posterFile = null;
        this.notifySaved(isNew ? 'Serata aggiunta all\'archivio' : 'Serata aggiornata', res);
        if (isNew) {
          this.draft.set(emptyArchiveEvent());
        } else {
          this.closed.emit();
        }
        // ricarica l'archivio: id assegnato dal backend e ordine per data
        this.eventService.loadArchiveEvents().subscribe();
      },
      error: (err) => {
        this.isSaving.set(false);
        this.toast.apiError(err, 'Salvataggio non riuscito');
      }
    });
  }

  // esito, con le foto collegate a ritroso dal backend
  private notifySaved(message: string, res: any) {
    const linked = Number(res?.linkedPhotos) || 0;
    if (linked > 0) {
      this.toast.success(`${message} · ${linked} ${linked === 1 ? 'foto collegata' : 'foto collegate'} in automatico`);
      this.eventService.loadPhotos().subscribe();
    } else {
      this.toast.success(message);
    }
    // i conteggi delle tipologie cambiano
    this.eventService.loadEventTypes().subscribe();
  }
}
