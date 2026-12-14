import { Component, input } from '@angular/core';

// Testata delle schede della dashboard; sotto il titolo si possono aggiungere righe e pulsanti
@Component({
  selector: 'app-dashboard-header',
  template: `
    <header class="mb-12 border-b-4 border-white pb-4 pt-6">
      <h1 class="text-3xl md:text-5xl font-black uppercase italic tracking-tighter leading-none">{{ heading() }}</h1>
      @if (subtitle()) {
        <p class="text-gray-500 text-xs mt-4 uppercase font-bold tracking-widest">// {{ subtitle() }}</p>
      }
      <ng-content />
    </header>
  `
})
export class DashboardHeaderComponent {
  heading = input.required<string>();
  subtitle = input('');
}
