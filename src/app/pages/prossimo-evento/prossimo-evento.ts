import { Component, inject, OnInit } from '@angular/core';
import { EventService } from '../../services/event.service';
import { LoaderComponent } from '../../components/loader/loader';
import { EventViewComponent } from '../../components/event-view/event-view';

// Pagina Next Night: la serata in programma (app-event-view), il caricamento o lo Stay Tuned
@Component({
  selector: 'app-prossimo-evento',
  imports: [LoaderComponent, EventViewComponent],
  templateUrl: './prossimo-evento.html'
})
export class ProssimoEventoComponent implements OnInit {
  private eventService = inject(EventService);

  eventData = this.eventService.nextEvent;
  eventStatus = this.eventService.nextEventStatus;
  hasUpcomingEvent = this.eventService.hasUpcomingEvent;

  ngOnInit() {
    if (this.eventStatus() !== 'ready') this.eventService.loadNextEvent().subscribe();
  }
}
