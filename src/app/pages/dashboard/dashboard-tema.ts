import { Component, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EventService } from '../../services/event.service';
import { ToastService } from '../../services/toast.service';
import { SiteTheme } from '../../models/event.model';

// Scheda 01: animazione del sito (neve / petali), automatica dalla tipologia o scelta a mano
@Component({
  selector: 'app-dashboard-tema',
  imports: [FormsModule],
  template: `
    <section class="border border-white/10 bg-black p-5 mt-8" aria-labelledby="tema-title">
      <p id="tema-title" class="enp-label-accent mb-4">// Animazioni_Sito</p>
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
      <p class="enp-hint mb-4">
        Automatico: neve per le serate Xmas, fiori di ciliegio per le Anime Night, fino alla fine della serata.
        Ora sul sito: <span class="text-white font-bold">{{ labels[current() ?? 'none'] }}</span>
      </p>
      <button type="button" class="enp-btn w-full border-purple-600 bg-purple-600 text-white hover:bg-white hover:text-black" [disabled]="saving()" (click)="save()">
        {{ saving() ? 'SALVATAGGIO...' : 'SALVA_ANIMAZIONI' }}
      </button>
    </section>
  `
})
export class DashboardTemaComponent {
  private eventService = inject(EventService);
  private toast = inject(ToastService);
  // ripartono dai valori salvati ogni volta che arriva il prossimo evento
  theme = linkedSignal<SiteTheme>(() => this.eventService.nextEvent().theme ?? 'auto');
  animations = linkedSignal(() => this.eventService.nextEvent().animations ?? true);
  current = this.eventService.siteAnimation;
  saving = signal(false);
  labels: Record<string, string> = { snow: 'Neve', sakura: 'Fiori di ciliegio', none: 'Nessuna animazione' };

  save() {
    this.saving.set(true);
    this.eventService.saveSiteTheme(this.theme(), this.animations()).subscribe({
      next: () => this.toast.success('Animazioni salvate'),
      error: err => this.toast.apiError(err, 'Animazioni non salvate')
    }).add(() => this.saving.set(false));
  }
}
