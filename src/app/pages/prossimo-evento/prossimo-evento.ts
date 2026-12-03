import { Component, computed, inject, OnInit, PLATFORM_ID } from '@angular/core';
import { DatePipe, DecimalPipe, isPlatformBrowser } from '@angular/common';
import { EventService } from '../../services/event.service';
import { LoaderComponent } from '../../components/loader/loader';

// shortcut: prezzo fisso finché la dashboard non permette di modificarlo; poi togliere il ripiego
const TICKET_PLACEHOLDER = 7;

@Component({
  selector: 'app-prossimo-evento',
  standalone: true,
  imports: [DatePipe, DecimalPipe, LoaderComponent],
  templateUrl: './prossimo-evento.html',
  styleUrl: './prossimo-evento.css',
})
export class ProssimoEventoComponent implements OnInit {
  private eventService = inject(EventService);
  private platformId = inject(PLATFORM_ID);

  eventData = this.eventService.nextEvent;
  eventStatus = this.eventService.nextEventStatus;
  hasUpcomingEvent = this.eventService.hasUpcomingEvent;

  // stessa regola del backend: si mostra ogni riga con almeno un campo compilato
  lineup = computed(() => this.eventData().lineup.filter(i => i.time?.trim() || i.act?.trim() || i.note?.trim()));

  ticketPrice = computed(() => this.eventData().price || TICKET_PLACEHOLDER);

  // il box Location apre il link scelto in dashboard (Instagram o Maps), altrimenti la ricerca su Google Maps
  locationUrl = computed(() => {
    const { mapsUrl, location, address } = this.eventData();
    return mapsUrl?.trim()
      || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${location} ${address}`)}`;
  });

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      if (this.eventStatus() !== 'ready') this.eventService.loadNextEvent().subscribe();
    }
  }
}
