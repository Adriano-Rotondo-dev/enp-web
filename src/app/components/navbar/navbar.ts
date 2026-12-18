import { DatePipe } from '@angular/common';
import { Component, HostListener, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { EventService } from '../../services/event.service';
import { SOCIALS } from '../../utils/links';


@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, DatePipe],
  templateUrl: './navbar.html'
})
export class NavbarComponent {
  private eventService = inject(EventService);
  // Menu State
  isMenuOpen = signal(false);
  nextEvent = this.eventService.nextEvent;
  hasUpcomingEvent = this.eventService.hasUpcomingEvent;
  socials = SOCIALS;

  // Link dinamici 
  navLinks = [
    { path: '/', label: 'Home'},
    { path: '/prossimo-evento', label: 'Next Night' },
    { path: '/archivio-eventi', label: 'Past Nights' },
    { path: '/archivio-foto', label: 'Gallery' },
    { path: '/chi-siamo', label: 'Crew' }
  ];

  toggleMenu() {
    this.isMenuOpen.update(val => !val);
    // la data della prossima serata nel menu: si carica solo se nessuna pagina l'ha già fatto
    if (this.isMenuOpen() && this.eventService.nextEventStatus() !== 'ready') this.eventService.loadNextEvent().subscribe();
  }

  @HostListener('document:keydown.escape')
  closeMenu() {
    this.isMenuOpen.set(false);
}
}