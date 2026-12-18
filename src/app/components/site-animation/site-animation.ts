import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map, startWith } from 'rxjs/operators';
import { EventService } from '../../services/event.service';

// Neve (serate Xmas) o petali di ciliegio (Anime Night) sopra le pagine pubbliche.
// Solo CSS su transform: leggero anche sui telefoni; sparisce con "riduci movimento".
@Component({
  selector: 'app-site-animation',
  template: `
    @if (animation() && !inStaffArea()) {
      <div class="fixed inset-0 z-30 pointer-events-none overflow-hidden motion-reduce:hidden" aria-hidden="true">
        @for (p of particles; track $index) {
          <span
            [class]="'particle ' + animation()"
            [style.left.%]="p.x"
            [style.--size.px]="p.size"
            [style.animation-duration.s]="p.duration"
            [style.animation-delay.s]="-p.delay"
          ></span>
        }
      </div>
    }
  `,
  styles: `
    .particle { position: absolute; top: -4vh; will-change: transform; animation: fall linear infinite; }
    .snow { width: var(--size); height: var(--size); border-radius: 50%; background: #fff; opacity: .7; }
    .sakura {
      width: calc(var(--size) * 1.7); height: var(--size); border-radius: 100% 0; background: #f2a7c3; opacity: .75;
      animation-name: drift;
    }
    @keyframes fall { to { transform: translate3d(4vw, 108vh, 0); } }
    @keyframes drift { to { transform: translate3d(-22vw, 108vh, 0) rotate(540deg); } }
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
  // 28 particelle con posizione, grandezza e velocità diverse, decise una volta sola
  particles = Array.from({ length: 28 }, () => ({
    x: Math.random() * 100,
    size: 3 + Math.random() * 4,
    duration: 9 + Math.random() * 9,
    delay: Math.random() * 18
  }));

  constructor() {
    // la prossima serata serve su ogni pagina per sapere se mostrare l'animazione
    // shortcut: su Home e Next Night la richiesta parte due volte al primo caricamento, unificarla se il traffico conta
    if (this.eventService.nextEventStatus() !== 'ready') this.eventService.loadNextEvent().subscribe();
  }
}
