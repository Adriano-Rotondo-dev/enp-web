import { Component, signal, OnInit, OnDestroy, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EventService } from '../../services/event.service';
import { LoaderComponent } from '../loader/loader';
import { InstagramIconComponent } from '../instagram-icon/instagram-icon';
import { INSTAGRAM_URL } from '../../utils/links';

@Component({
  selector: 'app-home',
  imports: [DatePipe, RouterLink, LoaderComponent, InstagramIconComponent],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class HomeComponent implements OnInit, OnDestroy {
  instagramUrl = INSTAGRAM_URL;
  private eventService = inject(EventService);

  // Legge lo stesso segnale centrale — nessuna duplicazione di dati
  nextEvent = this.eventService.nextEvent;
  eventStatus = this.eventService.nextEventStatus;
  hasUpcomingEvent = this.eventService.hasUpcomingEvent;

  images = ['/emp_1.webp', '/emp_2.webp', '/emp_3.webp'];
  currentIndex = signal(0);
  countdown = signal({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  private carouselTimer: any;
  private countdownTimer: any;

  ngOnInit() {
    if (this.eventStatus() !== 'ready') this.eventService.loadNextEvent().subscribe();
    this.carouselTimer = setInterval(() => this.nextImage(), 5000);
    this.updateCountdown();
    this.countdownTimer = setInterval(() => this.updateCountdown(), 1000);
  }

  ngOnDestroy() {
    clearInterval(this.carouselTimer);
    clearInterval(this.countdownTimer);
  }

  nextImage() { this.currentIndex.update(i => (i + 1) % this.images.length); }

  updateCountdown() {
    // conta fino all'orario di inizio; se manca, fino all'inizio del giorno
    const { date, time } = this.nextEvent();
    const start = time.match(/^\d{2}:\d{2}/)?.[0] ?? '00:00';
    const target = new Date(`${date.slice(0, 10)}T${start}`).getTime();
    const now = Date.now();
    const diff = target - now;

    if (isNaN(target) || diff <= 0) {
      this.countdown.set({ days: 0, hours: 0, minutes: 0, seconds: 0 });
      return;
    }
    this.countdown.set({
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
      seconds: Math.floor((diff % 60000) / 1000)
    });
  }
}