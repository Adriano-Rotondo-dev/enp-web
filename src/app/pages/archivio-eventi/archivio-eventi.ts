import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EventService } from '../../services/event.service';
import { LoaderComponent } from '../../components/loader/loader';
import { albumSlug } from '../../utils/albums';

@Component({
  selector: 'app-archivio-eventi',
  imports: [RouterLink, LoaderComponent],
  templateUrl: './archivio-eventi.html'
})
export class ArchivioEventiComponent implements OnInit {
  private eventService = inject(EventService);
  status = this.eventService.archiveStatus;
  albumSlug = albumSlug;

  events = this.eventService.archiveEvents; // già in ordine di data dal backend

  // poster già arrivati (o falliti): sugli altri resta il loader
  loaded = signal(new Set<number>());
  markLoaded(id: number) {
    this.loaded.update(ids => new Set(ids).add(id));
  }

  ngOnInit() {
    if (this.status() !== 'ready') this.eventService.loadArchiveEvents().subscribe();
  }
}
