import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { ProssimoEventoComponent } from './prossimo-evento';
import { EventService } from '../../services/event.service';
import { Lineup, NextEvent } from '../../models/event.model';

describe('ProssimoEvento', () => {
  let component: ProssimoEventoComponent;
  let fixture: ComponentFixture<ProssimoEventoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProssimoEventoComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProssimoEventoComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // evento futuro arrivato dal backend, con la lineup indicata
  const showEvent = async (lineup: Lineup[], extra: Partial<NextEvent> = {}) => {
    const service = TestBed.inject(EventService);
    service.nextEvent.set({
      id: '1', title: 'X', date: new Date(Date.now() + 7 * 86400000).toISOString(), time: '22:00',
      location: 'Mind House', address: 'Via San Lorenzo', description: '', lineup, ...extra
    });
    service.nextEventStatus.set('ready');
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture.nativeElement.textContent as string;
  };

  it('senza righe compilate mostra "Line up in arrivo"', async () => {
    const text = await showEvent([{ time: '', act: '', note: '' }]);
    expect(text).toContain('Line up in arrivo');
    expect(text).toContain('Line Up');
  });

  it('orario, artista e note sono facoltativi; le righe vuote non compaiono', async () => {
    const text = await showEvent([
      { time: '22:00', act: 'Dj Set' },
      { time: '', act: 'Senza orario' },
      { time: '01:00', act: '' },
      { time: '', act: 'Static Youth', note: 'Pop-punk da Catania' },
      { time: '', act: '', note: '' }
    ]);
    expect(fixture.nativeElement.querySelectorAll('li.pb-3:not(.border-dashed)').length).toBe(4);
    expect(text).toContain('Senza orario');
    expect(text).toContain('01:00');
    expect(text).toContain('Pop-punk da Catania');
    expect(text).not.toContain('Line up in arrivo');
    // la riga di note compare solo dove la nota c'è
    expect(fixture.nativeElement.querySelectorAll('li span.text-sm').length).toBe(1);
  });

  it('senza orario della serata il box Doors non compare', async () => {
    expect(await showEvent([])).toContain('Doors_');
    expect(await showEvent([], { time: '' })).not.toContain('Doors_');
  });

  it('box Ticket: prezzo dell\'evento, nascosto se è 0', async () => {
    expect(await showEvent([], { price: 10 })).toContain('10€');
    expect(await showEvent([], { price: 0 })).not.toContain('Ticket_');
  });

  it('box Location: nome (o solo "Location"), senza indirizzo; apre il link scelto o la ricerca su Maps', async () => {
    const text = await showEvent([], { mapsUrl: 'https://instagram.com/mindhouse' });
    expect(text).toContain('Mind House');
    expect(text).not.toContain('Via San Lorenzo');
    const link = () => fixture.nativeElement.querySelector('a[target=_blank]') as HTMLAnchorElement;
    expect(link().href).toBe('https://instagram.com/mindhouse');
    await showEvent([], { mapsUrl: '' });
    expect(link().href).toContain('google.com/maps/search/?api=1&query=Mind%20House%20Palermo');
    await showEvent([], { location: '' });
    expect(link().querySelector('h3')?.textContent?.trim()).toBe('Location');
  });

  it('mostra il flyer caricato al posto del segnaposto', async () => {
    expect(await showEvent([])).toContain('Flyer_in_arrivo');
    const text = await showEvent([], { flyerUrl: 'https://x/flyer.webp' });
    expect(text).not.toContain('Flyer_in_arrivo');
    expect((fixture.nativeElement.querySelector('img[src="https://x/flyer.webp"]'))).not.toBeNull();
  });
});
