import { Component, OnDestroy, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, of } from 'rxjs';
import { switchMap, tap } from 'rxjs/operators';
import { EventService } from '../../services/event.service';
import { ToastService } from '../../services/toast.service';
import { NextEvent, emptyNextEvent } from '../../models/event.model';
import { LoaderComponent } from '../../components/loader/loader';
import { EventViewComponent } from '../../components/event-view/event-view';
import { DashboardHeaderComponent } from './dashboard-header';
import { DashboardTemaComponent } from './dashboard-tema';

const LINEUP_ROWS = 4;

// Scheda 01 della dashboard: modifica del prossimo evento, con anteprima dal vivo della pagina Next Night.
// Con [planned] lo stesso modulo modifica un evento in programmazione (id vuoto = nuovo)
@Component({
  selector: 'app-dashboard-evento',
  imports: [FormsModule, LoaderComponent, EventViewComponent, DashboardHeaderComponent, DashboardTemaComponent],
  templateUrl: './dashboard-evento.html'
})
export class DashboardEventoComponent implements OnInit, OnDestroy {
  private eventService = inject(EventService);
  private toast = inject(ToastService);

  planned = input<NextEvent | null>(null);
  openPlanner = output<void>();
  closed = output<void>();
  saved = output<void>();
  // i due moduli possono stare insieme nella pagina: id diversi per le etichette
  idPrefix = computed(() => this.planned() ? 'planned-' : 'event-');
  saveLabel = computed(() => this.planned() ? 'SALVA_IN_PROGRAMMAZIONE' : 'UPDATE_STAGE_INFO');

  isSaving = signal(false);
  // tipologie di Archive Manager (caricate dalla cornice della dashboard)
  eventTypes = this.eventService.eventTypes;
  editableEvent = signal<NextEvent>(emptyNextEvent());

  // flyer scelto ma non ancora caricato (si carica con UPDATE_STAGE_INFO)
  flyerFile: File | null = null;
  removeFlyer = false;
  flyerPreview = signal<string | null>(null);

  ngOnInit() {
    const planned = this.planned();
    if (planned) {
      this.fillForm(planned);
      return;
    }
    this.eventService.loadNextEvent().subscribe({
      next: event => this.fillForm(event),
      complete: () => {
        if (this.eventService.nextEventStatus() !== 'ready') {
          this.toast.error('Evento attuale non caricato: ricarica la pagina prima di salvare');
        }
      }
    });
  }

  // un evento in programmazione è diventato il prossimo: il modulo riparte da quello
  reload() {
    this.resetFlyer();
    this.fillForm(this.eventService.nextEvent());
  }

  private fillForm(event: NextEvent) {
    // copia: il modulo modifica l'oggetto, che non deve cambiare nel service finché non si salva
    const copy = structuredClone(event);
    copy.eventTypeId ??= null; // "Nessuna" selezionata se il backend non la manda
    // almeno 4 righe da compilare: con la lineup vuota non ci sarebbero campi.
    // Le righe del tutto vuote il backend non le salva
    while (copy.lineup.length < LINEUP_ROWS) copy.lineup.push({ time: '', act: '', note: '' });
    this.editableEvent.set(copy);
  }

  ngOnDestroy() {
    this.revokePreview();
  }

  // --- FLYER ---

  onFlyerSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // permette di riscegliere lo stesso file
    if (!file) return;
    this.revokePreview();
    this.flyerFile = file;
    this.removeFlyer = false;
    this.flyerPreview.set(URL.createObjectURL(file));
  }

  clearFlyer() {
    this.revokePreview();
    this.flyerFile = null;
    this.flyerPreview.set(null);
    // il flyer già online si toglie al salvataggio; nell'anteprima sparisce subito
    this.removeFlyer = !!this.editableEvent().flyerUrl;
    this.editableEvent.update(e => ({ ...e, flyerUrl: null }));
  }

  // --- SALVATAGGIO ---

  saveCurrentEvent() {
    this.isSaving.set(true);
    const flyerChange = this.flyerFile ?? (this.removeFlyer ? null : undefined);
    const event = structuredClone(this.editableEvent());
    const isPlanned = !!this.planned();
    const save: Observable<{ id?: string }> = isPlanned
      ? this.eventService.savePlannedEvent(event).pipe(
          // se poi il flyer non si carica, il nuovo tentativo modifica questo evento e non ne crea un altro
          tap(({ id }) => this.editableEvent.update(e => ({ ...e, id })))
        )
      : this.eventService.updateNextEvent(event);
    save.pipe(
      // il flyer si carica (o si toglie) solo dopo che l'evento è stato salvato
      switchMap(({ id }) => flyerChange === undefined
        ? of(null)
        : this.eventService.updateEventFlyer(flyerChange, isPlanned ? id : undefined))
    ).subscribe({
      next: (flyer) => {
        if (flyer) this.editableEvent.update(e => ({ ...e, flyerUrl: flyer.flyerUrl }));
        this.resetFlyer();
        this.toast.success(isPlanned ? 'Salvato in programmazione' : 'Evento aggiornato');
        this.isSaving.set(false);
        if (isPlanned) this.saved.emit();
      },
      error: (err) => {
        // il backend spiega cosa manca (es. "Campo obbligatorio mancante: title")
        this.toast.apiError(err, 'Salvataggio non riuscito');
        this.isSaving.set(false);
      }
    });
  }

  clearEvent() {
    if (!confirm('Svuotare tutte le info del prossimo evento, flyer compreso? Sul sito comparirà subito "Stay Tuned". Non si può annullare.')) return;
    this.isSaving.set(true);
    this.eventService.clearNextEvent().subscribe({
      next: () => {
        this.resetFlyer();
        this.fillForm(this.eventService.nextEvent());
        this.toast.success('Info del prossimo evento svuotate');
        this.isSaving.set(false);
      },
      error: (err) => {
        this.toast.apiError(err, 'Operazione non riuscita');
        this.isSaving.set(false);
      }
    });
  }

  private resetFlyer() {
    this.revokePreview();
    this.flyerFile = null;
    this.removeFlyer = false;
    this.flyerPreview.set(null);
  }

  private revokePreview() {
    const url = this.flyerPreview();
    if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
  }
}
