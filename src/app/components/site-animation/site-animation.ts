import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map, startWith } from 'rxjs/operators';
import { EventService } from '../../services/event.service';
import { ParticlesComponent } from './particles';

// Neve (serate Xmas) o petali di ciliegio (Anime Night) sopra tutte le pagine pubbliche.
@Component({
  selector: 'app-site-animation',
  imports: [ParticlesComponent],
  template: `
    @if (animation(); as animation) {
      @if (!inStaffArea()) {
        <app-particles class="!fixed z-30 [--w:100vw] [--fall:108vh]" [animation]="animation" />
      }
    }
  `
})
export class SiteAnimationComponent {
  private eventService = inject(EventService);
  private router = inject(Router);
  animation = this.eventService.siteAnimation;
  // niente animazioni in backstage e dashboard
  inStaffArea = toSignal(
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd),
      startWith(null), // anche la pagina aperta per prima, se la navigazione è già finita
      map(() => this.router.url.startsWith('/backstage') || location.pathname.startsWith('/backstage'))
    ),
    { requireSync: true }
  );
  constructor() {
    // la prossima serata serve su ogni pagina per sapere se mostrare l'animazione
    // shortcut: su Home e Next Night la richiesta parte due volte al primo caricamento, unificarla se il traffico conta
    if (this.eventService.nextEventStatus() !== 'ready') this.eventService.loadNextEvent().subscribe();
  }
}
