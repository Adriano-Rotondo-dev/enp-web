import { Component, computed, input } from '@angular/core';

// Barra di avanzamento della dashboard: "Testo N / totale", percentuale e barra.
@Component({
  selector: 'app-progress-bar',
  template: `
    <div class="flex justify-between gap-4 text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">
      <span>{{ text() }} {{ done() }} / {{ total() }}</span>
      <span>{{ percent() }}%</span>
    </div>
    <div
      class="h-2 bg-white/10 overflow-hidden"
      role="progressbar"
      [attr.aria-label]="label()"
      [attr.aria-valuenow]="done()"
      aria-valuemin="0"
      [attr.aria-valuemax]="total()"
    >
      <div class="h-full transition-all duration-300" [class]="color() === 'red' ? 'bg-red-600' : 'bg-purple-600'" [style.width.%]="percent()"></div>
    </div>
  `
})
export class ProgressBarComponent {
  done = input.required<number>();
  total = input.required<number>();
  text = input.required<string>(); // visibile, es. "Invio"
  label = input.required<string>(); // per i lettori di schermo
  color = input<'purple' | 'red'>('purple');
  percent = computed(() => (this.total() ? Math.round((this.done() / this.total()) * 100) : 0));
}
