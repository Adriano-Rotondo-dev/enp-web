import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { DashboardEventoComponent } from './dashboard-evento';
import { EventService } from '../../services/event.service';
import { ToastService } from '../../services/toast.service';

const EVENT = {
  id: '1', title: 'X', date: '2026-10-17T00:00:00', time: '22:00', location: '', address: '', description: '', lineup: []
};

describe('Dashboard - prossimo evento', () => {
  let component: DashboardEventoComponent;
  let fixture: ComponentFixture<DashboardEventoComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardEventoComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardEventoComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  it('se l\'evento non si carica il modulo resta vuoto e compare un avviso', () => {
    const toast = TestBed.inject(ToastService);
    http.expectOne(r => r.url.endsWith('/get-event.php')).flush('errore', { status: 500, statusText: 'Server Error' });
    expect(component.editableEvent().title).toBe('');
    expect(toast.toasts().some(t => t.type === 'error')).toBe(true);
  });

  it('mostra la data dell\'evento nel campo Data (il backend la manda con l\'ora)', async () => {
    http.expectOne(r => r.url.endsWith('/get-event.php')).flush(EVENT);
    fixture.detectChanges();
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('input[type=date]') as HTMLInputElement;
    expect(input.value).toBe('2026-10-17');
  });

  it('con la lineup vuota offre comunque 4 righe da compilare', () => {
    http.expectOne(r => r.url.endsWith('/get-event.php')).flush(EVENT);
    expect(component.editableEvent().lineup.length).toBe(4);
  });

  it('le modifiche non salvate non cambiano l\'evento mostrato nel sito', () => {
    http.expectOne(r => r.url.endsWith('/get-event.php')).flush(EVENT);
    component.editableEvent().title = 'Bozza';
    expect(TestBed.inject(EventService).nextEvent().title).toBe('X');
  });

  it('l\'anteprima dal vivo segue il modulo mentre si scrive', async () => {
    http.expectOne(r => r.url.endsWith('/get-event.php')).flush(EVENT);
    fixture.detectChanges();
    await fixture.whenStable();
    const preview = () => (fixture.nativeElement.querySelector('aside app-event-view') as HTMLElement).textContent!;
    const type = async (id: string, value: string) => {
      const input = fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();
    };
    await type('event-title', 'Xmas Night');
    await type('event-price', '8');
    await type('event-location', '');
    expect(preview()).toContain('Xmas Night');
    expect(preview()).toContain('8€');
    expect(fixture.nativeElement.querySelector('aside app-event-view a[target=_blank]')).toBeNull(); // senza location niente box
    expect(TestBed.inject(EventService).nextEvent().title).toBe('X'); // il sito non cambia finché non si salva
  });

  it('il flyer scelto si carica dopo il salvataggio dell\'evento', () => {
    http.expectOne(r => r.url.endsWith('/get-event.php')).flush(EVENT);
    const file = new File(['x'], 'flyer.jpg', { type: 'image/jpeg' });
    component.onFlyerSelected({ target: { files: [file], value: 'flyer.jpg' } } as unknown as Event);
    expect(component.flyerPreview()).toMatch(/^blob:/);
    component.saveCurrentEvent();
    http.expectOne(r => r.url.endsWith('/update-event.php')).flush({ success: true });
    const up = http.expectOne(r => r.url.endsWith('/event-flyer.php'));
    expect(up.request.method).toBe('POST');
    expect((up.request.body as FormData).get('file')).toBeTruthy();
    up.flush({ flyerUrl: 'https://x/flyer.webp' });
    expect(component.editableEvent().flyerUrl).toBe('https://x/flyer.webp');
    expect(component.flyerPreview()).toBeNull();
    expect(TestBed.inject(EventService).nextEvent().flyerUrl).toBe('https://x/flyer.webp');
  });

  it('[ Togli flyer ] lo rimuove al salvataggio', () => {
    http.expectOne(r => r.url.endsWith('/get-event.php')).flush({ ...EVENT, flyerUrl: 'https://x/vecchio.webp' });
    component.clearFlyer();
    component.saveCurrentEvent();
    http.expectOne(r => r.url.endsWith('/update-event.php')).flush({ success: true });
    const del = http.expectOne(r => r.url.endsWith('/event-flyer.php'));
    expect(del.request.method).toBe('DELETE');
    del.flush({ flyerUrl: null });
  });

  it('senza modifiche al flyer non chiama event-flyer.php', () => {
    http.expectOne(r => r.url.endsWith('/get-event.php')).flush(EVENT);
    component.saveCurrentEvent();
    http.expectOne(r => r.url.endsWith('/update-event.php')).flush({ success: true });
    http.expectNone(r => r.url.endsWith('/event-flyer.php'));
  });

  it('la tipologia (uso interno) si sceglie tra quelle di Archive Manager e si salva con l\'evento', async () => {
    TestBed.inject(EventService).eventTypes.set([
      { id: 1, prefix: 'EMONIGHT', label: 'Emo Night' },
      { id: 2, prefix: 'EMOXMAS', label: 'Emo Xmas Night' }
    ]);
    http.expectOne(r => r.url.endsWith('/get-event.php')).flush(EVENT);
    fixture.detectChanges();
    await fixture.whenStable();
    const select = fixture.nativeElement.querySelector('#event-type') as HTMLSelectElement;
    expect(component.editableEvent().eventTypeId).toBeNull(); // il backend non la mandava: "Nessuna"
    expect([...select.options].map(o => o.textContent!.trim())).toEqual(['— Nessuna —', 'Emo Night (EMONIGHT)', 'Emo Xmas Night (EMOXMAS)']);

    select.value = select.options[2].value;
    select.dispatchEvent(new Event('change'));
    component.saveCurrentEvent();
    const req = http.expectOne(r => r.url.endsWith('/update-event.php'));
    expect(req.request.body.eventTypeId).toBe(2);
    req.flush({ success: true });
    // non compare nell'anteprima del sito
    expect((fixture.nativeElement.querySelector('aside') as HTMLElement).textContent).not.toContain('Emo Xmas');
  });

  it('[ Svuota info ] chiede conferma, poi svuota modulo ed evento del sito', () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    http.expectOne(r => r.url.endsWith('/get-event.php')).flush({ ...EVENT, flyerUrl: 'f.jpg', price: 7, eventTypeId: 2, lineup: [{ time: '', act: 'Band' }] });
    component.clearEvent();
    http.expectNone(r => r.method === 'DELETE');
    expect(component.editableEvent().title).toBe('X');

    confirmSpy.mockReturnValue(true);
    component.clearEvent();
    http.expectOne(r => r.method === 'DELETE' && r.url.endsWith('/update-event.php')).flush({ success: true });
    expect(component.editableEvent()).toEqual(expect.objectContaining({ title: '', date: '', price: 0, flyerUrl: null, eventTypeId: null }));
    expect(component.editableEvent().lineup.every(r => !r.act)).toBe(true);
    expect(component.editableEvent().lineup.length).toBe(4);
    expect(TestBed.inject(EventService).hasUpcomingEvent()).toBe(false);
    confirmSpy.mockRestore();
  });
});
