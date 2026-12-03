import { Component, inject, OnInit, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { EventService } from '../../services/event.service';
import { LoaderComponent } from '../../components/loader/loader';
import { EventViewComponent } from '../../components/event-view/event-view';

// Pagina Next Night: la serata in programma (app-event-view), il caricamento o lo Stay Tuned
@Component({
  selector: 'app-prossimo-evento',
  standalone: true,
  imports: [LoaderComponent, EventViewComponent],
  templateUrl: './prossimo-evento.html'
})
export class ProssimoEventoComponent implements OnInit {
  private eventService = inject(EventService);
  private platformId = inject(PLATFORM_ID);

  eventData = this.eventService.nextEvent;
  eventStatus = this.eventService.nextEventStatus;
  hasUpcomingEvent = this.eventService.hasUpcomingEvent;

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      if (this.eventStatus() !== 'ready') this.eventService.loadNextEvent().subscribe();
    }
  }
}
