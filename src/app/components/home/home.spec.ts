import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { HomeComponent } from './home';
import { EventService } from '../../services/event.service';
import { emptyNextEvent } from '../../models/event.model';

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // evento fra due giorni, con la data nel formato del backend
  const showEvent = async (fields: object) => {
    const day = new Date(Date.now() + 2 * 86400000);
    const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
    const service = TestBed.inject(EventService);
    service.nextEvent.set({ ...emptyNextEvent(), title: 'Serata', date: `${iso}T00:00:00`, ...fields });
    service.nextEventStatus.set('ready');
    component.updateCountdown();
    await fixture.whenStable();
    const { days, hours, minutes, seconds } = component.countdown();
    const end = Date.now() + ((days * 24 + hours) * 60 + minutes) * 60000 + seconds * 1000;
    return new Date(Math.round(end / 60000) * 60000).getHours();
  };

  it('il conto alla rovescia arriva all\'orario di inizio, o a mezzanotte se manca', async () => {
    expect(await showEvent({ time: '22:00' })).toBe(22);
    expect(await showEvent({ time: '' })).toBe(0);
  });

  it('senza location e descrizione non restano barre o virgolette vuote', async () => {
    await showEvent({});
    const box = () => fixture.nativeElement.querySelector('#countdown').textContent;
    expect(box()).not.toContain('//  ');
    expect(box()).not.toContain('""');
    expect(box()).not.toContain('Next Event //');
    await showEvent({ location: 'Mind House', description: 'Prova' });
    expect(box()).toContain('Next Event // Mind House');
    expect(box()).toContain('"Prova"');
  });
});
