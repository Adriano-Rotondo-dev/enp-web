import { Component, input } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { LoaderComponent } from '../loader/loader';
import { NextEvent } from '../../models/event.model';

// Contenuto della pagina Next Night per una serata in programma.
// Usato dalla pagina pubblica e dall'anteprima dal vivo della dashboard: il layout segue la larghezza
// del riquadro che lo contiene (container query), non dello schermo.
// Niente computed(): in dashboard il modulo modifica l'oggetto evento senza cambiarne il riferimento,
// quindi i valori derivati si ricalcolano a ogni controllo della vista.
@Component({
  selector: 'app-event-view',
  standalone: true,
  imports: [DatePipe, DecimalPipe, LoaderComponent],
  templateUrl: './event-view.html',
  styleUrl: './event-view.css'
})
export class EventViewComponent {
  event = input.required<NextEvent>();
  // anteprima del flyer appena scelto in dashboard (non ancora caricato)
  flyerPreview = input<string | null>(null);

  // stessa regola del backend: si mostra ogni riga con almeno un campo compilato
  lineup() {
    return this.event().lineup.filter(i => i.time?.trim() || i.act?.trim() || i.note?.trim());
  }

  flyer() {
    return this.flyerPreview() ?? this.event().flyerUrl ?? null;
  }

  // il box Location apre il link scelto in dashboard (Instagram o Maps), altrimenti la ricerca su Google Maps
  locationUrl() {
    const { mapsUrl, location } = this.event();
    const query = `${location?.trim() ?? ''} Palermo`.trim();
    return mapsUrl?.trim() || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }
}
