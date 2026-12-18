import { DatePipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EventService, resolveAnimation } from '../../services/event.service';
import { ToastService } from '../../services/toast.service';
import { SiteTheme } from '../../models/event.model';
import { ParticlesComponent } from '../../components/site-animation/particles';
import { DashboardHeaderComponent } from './dashboard-header';
import { LoaderComponent } from '../../components/loader/loader';

// Scheda 04: animazione del sito (neve / petali), automatica dalla tipologia o scelta a mano.
// L'anteprima compare solo se la scelta produce un'animazione; finché la serata non è caricata c'è il loader.
@Component({
  selector: 'app-dashboard-tema',
  imports: [FormsModule, DatePipe, ParticlesComponent, DashboardHeaderComponent, LoaderComponent],
  template: `
    <app-dashboard-header heading="Tema_Sito" subtitle="Animazioni su tutte le pagine pubbliche" />

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
      <section class="border border-white/10 bg-white/5 p-6" aria-labelledby="tema-title">
        <p id="tema-title" class="enp-label-accent mb-4">// Opzioni</p>
        <div class="flex flex-col gap-2 mb-4">
          <label for="site-theme" class="enp-label">Tema</label>
          <select id="site-theme" class="enp-input w-full" [(ngModel)]="theme">
            <option value="auto">Automatico (dalla tipologia)</option>
            <option value="snow">Neve</option>
            <option value="sakura">Fiori di ciliegio</option>
            <option value="none">Nessun tema</option>
          </select>
        </div>
        <label class="flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-gray-300 mb-4 cursor-pointer">
          <input type="checkbox" class="accent-purple-600 w-4 h-4" [(ngModel)]="animations" />
          Animazioni attive
        </label>
        <p class="enp-hint mb-2">
          Automatico: neve per le serate Xmas, fiori di ciliegio per le Anime Night, fino alla fine della serata.
        </p>
        <p class="enp-hint mb-2">
          Prossima serata:
          @if (upcoming()) {
            <span class="text-white font-bold">{{ event().title }} del {{ event().date | date: 'dd.MM.yyyy' }}</span>
            ({{ event().eventTypePrefix || 'senza tipologia' }})
          } @else {
            <span class="text-white font-bold">nessuna in programma</span>
          }
        </p>
        <p class="enp-hint mb-6">Ora sul sito: <span class="text-white font-bold">{{ labels[current() ?? 'none'] }}</span></p>
        <button
          type="button"
          class="enp-btn w-full border-purple-600 bg-purple-600 text-white hover:bg-white hover:text-black"
          [disabled]="saving()"
          (click)="save()"
        >
          {{ saving() ? 'SALVATAGGIO...' : 'SALVA_TEMA' }}
        </button>
      </section>

      @if (status() === 'loading') {
        <aside aria-label="Anteprima dell'animazione scelta" class="relative h-64 border border-purple-600/40 bg-black">
          <app-loader overlay size="sm" label="Caricamento anteprima" />
        </aside>
      } @else if (preview(); as animation) {
        <aside aria-label="Anteprima dell'animazione scelta">
          <p class="enp-label-accent mb-3">// Anteprima — {{ labels[animation] }}</p>
          <div class="relative h-64 border border-purple-600/40 bg-black overflow-hidden [--w:100%] [--fall:17rem]">
            <div class="absolute left-5 bottom-6">
              <span class="text-[9px] bg-purple-600 text-black font-black px-2 py-0.5 uppercase tracking-widest">// next_night</span>
              <p class="mt-2 text-2xl font-black uppercase italic leading-none">{{ event().title || 'Emo Night' }}</p>
            </div>
            <app-particles [animation]="animation" />
          </div>
          <p class="text-[9px] uppercase text-gray-500 mt-3">Mostra la scelta attuale, anche prima di salvare.</p>
        </aside>
      }
    </div>
  `
})
export class DashboardTemaComponent {
  private eventService = inject(EventService);
  private toast = inject(ToastService);
  event = this.eventService.nextEvent;
  upcoming = this.eventService.hasUpcomingEvent;
  status = this.eventService.nextEventStatus;
  // ripartono dai valori salvati ogni volta che arriva il prossimo evento
  theme = linkedSignal<SiteTheme>(() => this.event().theme ?? 'auto');
  animations = linkedSignal(() => this.event().animations ?? true);
  current = this.eventService.siteAnimation;
  preview = computed(() => resolveAnimation(this.theme(), this.animations(), this.event().eventTypePrefix, this.upcoming()));
  saving = signal(false);
  labels: Record<string, string> = { snow: 'Neve', sakura: 'Fiori di ciliegio', none: 'Nessuna animazione' };

  save() {
    this.saving.set(true);
    this.eventService.saveSiteTheme(this.theme(), this.animations()).subscribe({
      next: () => this.toast.success('Tema salvato'),
      error: err => this.toast.apiError(err, 'Tema non salvato')
    }).add(() => this.saving.set(false));
  }
}
