import { Component, OnInit, inject, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { EventService } from '../../services/event.service';
import { ToastService } from '../../services/toast.service';
import { NextEvent } from '../../models/event.model';
import { LoaderComponent } from '../../components/loader/loader';
import { DashboardEventoComponent } from './dashboard-evento';

// Programmazione eventi (si apre dalla scheda 01): serate in preparazione, visibili solo in dashboard.
// Il modulo è lo stesso del Prossimo Evento.
@Component({
  selector: 'app-dashboard-programmazione',
  standalone: true,
  imports: [DatePipe, LoaderComponent, DashboardEventoComponent],
  templateUrl: './dashboard-programmazione.html'
})
export class DashboardProgrammazioneComponent implements OnInit {
  private eventService = inject(EventService);
  private toast = inject(ToastService);

  closed = output<void>();
  // il prossimo evento è cambiato: la scheda 01 deve rileggerlo
  promoted = output<void>();

  readonly max = 10; // stesso limite del backend
  events = this.eventService.plannedEvents;
  eventTypes = this.eventService.eventTypes;
  status = signal<'loading' | 'ready' | 'unavailable'>('loading');
  busy = signal(false);
  // evento aperto nel modulo (id vuoto = nuovo), null = elenco
  editing = signal<NextEvent | null>(null);

  ngOnInit() {
    this.load();
  }

  load() {
    this.eventService.loadPlannedEvents().subscribe({
      next: () => this.status.set('ready'),
      error: () => {
        if (this.status() !== 'ready') this.status.set('unavailable');
        this.toast.error('Programmazione non caricata');
      }
    });
  }

  typeLabel(event: NextEvent): string {
    return this.eventTypes().find(t => t.id === event.eventTypeId)?.label ?? '';
  }

  missing(event: NextEvent): string {
    return [!event.title && 'titolo', !event.date && 'data'].filter(Boolean).join(' e ');
  }

  newEvent() {
    this.editing.set({
      id: '', title: '', date: '', time: '', location: '', address: '', description: '', lineup: []
    });
  }

  onSaved() {
    this.editing.set(null);
    this.load();
  }

  promote(event: NextEvent) {
    const missing = this.missing(event);
    if (missing) {
      this.toast.error(`Per renderlo Prossimo Evento manca: ${missing}`);
      return;
    }
    const current = this.eventService.hasUpcomingEvent() ? this.eventService.nextEvent().title : '';
    const swap = current ? ` "${current}" torna in programmazione.` : '';
    if (!confirm(`Rendere "${event.title}" il Prossimo Evento? Sarà subito visibile sul sito.${swap}`)) return;
    this.run(this.eventService.promotePlannedEvent(event.id), `"${event.title}" è il Prossimo Evento`, () => this.promoted.emit());
  }

  remove(event: NextEvent) {
    if (!confirm(`Eliminare "${event.title || 'Senza titolo'}" dalla programmazione?`)) return;
    this.run(this.eventService.deletePlannedEvent(event.id), 'Evento eliminato');
  }

  private run(request: ReturnType<EventService['deletePlannedEvent']>, message: string, done?: () => void) {
    this.busy.set(true);
    request.subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.success(message);
        this.load();
        done?.();
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(err?.error?.error ?? 'Operazione non riuscita');
        this.load(); // l'elenco può essere cambiato da un altro admin
      }
    });
  }
}
