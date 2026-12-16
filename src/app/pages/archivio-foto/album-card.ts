import { Component, OnDestroy, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PhotoAlbum, albumDate, albumSlug } from '../../utils/albums';
import { LoaderComponent } from '../../components/loader/loader';

const SLIDES = 5;
const START_AFTER_MS = 2000;
const EVERY_MS = 1200;

// Copertina di un album nella galleria: bianco e nero, a colori al passaggio del mouse;
// dopo 2 secondi di mouse fermo sopra scorre tra le prime 5 foto.
@Component({
  selector: 'app-album-card',
  imports: [RouterLink, LoaderComponent],
  template: `
    <a
      [routerLink]="['/archivio-foto', slug()]"
      (mouseenter)="start()"
      (mouseleave)="stop()"
      [attr.aria-label]="'Apri l\\'album ' + album().event.vol + ' ' + album().event.name + ', ' + album().photos.length + ' foto'"
      class="group relative block overflow-hidden bg-gray-900 border border-white/10 aspect-4/5 cursor-crosshair focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-purple-600"
    >
      <!-- le altre foto si caricano solo al primo passaggio del mouse -->
      @for (src of hovered() ? slides() : slides().slice(0, 1); track $index) {
        <div class="absolute inset-0 transition-opacity duration-700" [class.opacity-0]="$index !== current()">
          <img
            [src]="src"
            alt=""
            [loading]="eager() ? 'eager' : 'lazy'"
            (load)="$index === 0 && loaded.set(true)"
            (error)="$index === 0 && loaded.set(true)"
            class="w-full h-full object-cover transition-all duration-700 grayscale group-hover:grayscale-0 group-hover:scale-105 opacity-80 group-hover:opacity-100"
          />
        </div>
      }
      @if (!loaded()) {
        <app-loader size="sm" class="absolute inset-0 grid place-items-center bg-gray-900" />
      }
      @if (playing()) {
        <div class="absolute top-4 right-4 flex gap-1" aria-hidden="true">
          @for (src of slides(); track $index) {
            <span class="w-4 h-0.5" [class]="$index === current() ? 'bg-purple-500' : 'bg-white/40'"></span>
          }
        </div>
      }
      <!-- sul telefono il passaggio del mouse non esiste: titolo e data sempre visibili -->
      <div
        class="absolute inset-0 bg-linear-to-t from-black via-transparent to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100 transition-all duration-300 flex flex-col justify-end p-6"
      >
        <span class="text-purple-500 font-black text-xs uppercase tracking-widest mb-1">
          // {{ album().event.vol }} · {{ album().photos.length }} foto
        </span>
        <h3
          class="text-white font-black text-3xl uppercase tracking-tighter transform translate-y-4 group-hover:translate-y-0 pointer-coarse:translate-y-0 transition-transform duration-500"
        >
          {{ album().event.name }}
        </h3>
        <p class="text-gray-400 text-[10px] uppercase tracking-widest mt-1">{{ date() }}</p>
        <div class="w-0 group-hover:w-full h-0.5 bg-purple-600 transition-all duration-700 mt-2"></div>
      </div>
    </a>
  `
})
export class AlbumCardComponent implements OnDestroy {
  album = input.required<PhotoAlbum>();
  eager = input(false); // prima copertina della pagina: si carica subito

  slides = computed(() => this.album().photos.slice(0, SLIDES).map(p => p.thumbUrl || p.url));
  date = computed(() => albumDate(this.album().event));
  slug = computed(() => albumSlug(this.album().event));
  current = signal(0);
  hovered = signal(false);
  playing = signal(false);
  loaded = signal(false);
  private timers: ReturnType<typeof setTimeout>[] = [];

  start() {
    this.hovered.set(true);
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || this.slides().length < 2) return;
    this.timers.push(setTimeout(() => {
      this.playing.set(true);
      this.timers.push(setInterval(() => this.current.update(i => (i + 1) % this.slides().length), EVERY_MS));
    }, START_AFTER_MS));
  }

  stop() {
    this.timers.forEach(t => clearTimeout(t)); // vale anche per setInterval
    this.timers = [];
    this.playing.set(false);
    this.current.set(0);
  }

  ngOnDestroy() {
    this.stop();
  }
}
