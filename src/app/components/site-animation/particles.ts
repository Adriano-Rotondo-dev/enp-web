import { Component, input } from '@angular/core';
import { SiteAnimation } from '../../services/event.service';

// Neve o petali che cadono dentro il contenitore. Chi lo usa imposta --w (larghezza) e --fall (altezza da percorrere).
// Solo CSS su transform: leggero anche sui telefoni; sparisce con "riduci movimento".
@Component({
  selector: 'app-particles',
  host: { class: 'absolute inset-0 overflow-hidden pointer-events-none motion-reduce:hidden', 'aria-hidden': 'true' },
  template: `
    @for (p of particles; track $index) {
      <span
        [class]="'particle ' + animation()"
        [style.left.%]="p.x"
        [style.--size.px]="p.size"
        [style.animation-duration.s]="p.duration"
        [style.animation-delay.s]="-p.delay"
      ></span>
    }
  `,
  styles: `
    .particle { position: absolute; top: -4%; will-change: transform; animation: fall linear infinite; }
    .snow { width: var(--size); height: var(--size); border-radius: 50%; background: #fff; opacity: .7; }
    .sakura {
      width: calc(var(--size) * 1.7); height: var(--size); border-radius: 100% 0; background: #f2a7c3; opacity: .75;
      animation-name: drift;
    }
    @keyframes fall { to { transform: translate3d(calc(var(--w) * .04), var(--fall), 0); } }
    @keyframes drift { to { transform: translate3d(calc(var(--w) * -.22), var(--fall), 0) rotate(540deg); } }
  `
})
export class ParticlesComponent {
  animation = input.required<SiteAnimation>();
  // 28 particelle con posizione, grandezza e velocità diverse, decise una volta sola
  particles = Array.from({ length: 28 }, () => ({
    x: Math.random() * 100,
    size: 3 + Math.random() * 4,
    duration: 9 + Math.random() * 9,
    delay: Math.random() * 18
  }));
}
