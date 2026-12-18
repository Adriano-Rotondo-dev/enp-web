import { Component, OnInit, inject, signal } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { EventService } from '../../services/event.service';
import { DashboardEventoComponent } from './dashboard-evento';
import { DashboardProgrammazioneComponent } from './dashboard-programmazione';
import { DashboardArchivioComponent } from './dashboard-archivio';
import { DashboardFotoComponent } from './dashboard-foto';
import { DashboardTemaComponent } from './dashboard-tema';

// Cornice della dashboard: menu, schede e logout. Le schede restano montate (solo nascoste),
// così file in caricamento, filtri e moduli non si perdono cambiando scheda.
@Component({
  selector: 'app-dashboard',
  imports: [DashboardEventoComponent, DashboardProgrammazioneComponent, DashboardArchivioComponent, DashboardFotoComponent, DashboardTemaComponent],
  templateUrl: './dashboard.html'
})
export class DashboardComponent implements OnInit {
  private auth = inject(AuthService);
  private eventService = inject(EventService);

  readonly tabs = [
    { id: 'evento', num: '01', label: 'Prossimo Evento', short: 'Evento' },
    { id: 'archivio', num: '02', label: 'Gestione Archivio', short: 'Archivio' },
    { id: 'foto', num: '03', label: 'Archivio Foto', short: 'Foto' },
    { id: 'tema', num: '04', label: 'Tema Sito', short: 'Tema' }
  ] as const;
  activeTab = signal<'evento' | 'archivio' | 'foto' | 'tema'>('evento');
  // scheda 01: aperta la Programmazione eventi al posto del Prossimo Evento
  planning = signal(false);
  isConfirmingLogout = signal(false);

  ngOnInit() {
    // dati condivisi dalle schede Archivio e Foto (il prossimo evento lo carica la sua scheda)
    this.eventService.loadArchiveEvents().subscribe();
    this.eventService.loadPhotos().subscribe();
    this.eventService.loadEventTypes().subscribe();
  }

  logout() {
    if (!this.isConfirmingLogout()) {
      this.isConfirmingLogout.set(true);
      setTimeout(() => this.isConfirmingLogout.set(false), 3000);
    } else {
      this.auth.logout(); // naviga già su /backstage
    }
  }
}
