import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { DashboardComponent } from './dashboard';
import { ToastService } from '../../services/toast.service';

const NEXT = { id: '1', title: 'Attuale', date: '2099-01-10T00:00:00', time: '', location: '', address: '', description: '', price: 0, lineup: [] };
const PLANNED = [
  { ...NEXT, id: '7', title: 'Futuro', date: '2099-02-20', eventTypeId: 1 },
  { ...NEXT, id: '8', title: '', date: '' }
];

describe('Dashboard - programmazione eventi', () => {
  let fixture: ComponentFixture<DashboardComponent>;
  let http: HttpTestingController;
  const el = () => fixture.nativeElement as HTMLElement;
  const render = async () => { fixture.detectChanges(); await fixture.whenStable(); };
  const buttons = (text: string, root: ParentNode = el()) =>
    Array.from(root.querySelectorAll('button')).filter(b => b.textContent?.includes(text)) as HTMLButtonElement[];
  const planner = () => el().querySelector('app-dashboard-programmazione')!;
  const isPlannerGet = (r: { url: string; method: string }) => r.method === 'GET' && r.url.endsWith('/planned-events.php');

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    fixture = TestBed.createComponent(DashboardComponent);
    http = TestBed.inject(HttpTestingController);
    await render();
    http.expectOne(r => r.url.endsWith('/get-event.php')).flush(NEXT);
    http.expectOne(r => r.url.endsWith('/event-types/get.php')).flush([{ id: 1, prefix: 'EMONIGHT', label: 'Emo Night' }]);
    buttons('Programmazione eventi')[0].click();
    await render();
    http.expectOne(isPlannerGet).flush(PLANNED);
    await render();
  });

  it('elenca gli eventi e segnala cosa manca; si torna al Prossimo Evento', async () => {
    const rows = planner().querySelectorAll('li');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Emo Night');
    expect(rows[1].textContent).toContain('Manca: titolo e data');
    expect(el().querySelector('app-dashboard-evento')!.classList).toContain('hidden');
    buttons('Torna a Prossimo Evento')[0].click();
    await render();
    expect(planner()).toBeNull();
    expect(el().querySelector('app-dashboard-evento')!.classList).not.toContain('hidden');
  });

  it('salva un nuovo evento vuoto, poi il flyer su quell\'evento', async () => {
    buttons('Nuovo evento')[0].click();
    await render();
    // etichette e campi dei due moduli non si confondono
    expect(planner().querySelector('#planned-title')).not.toBeNull();
    expect((planner().querySelector('label[for="planned-title"]') as HTMLLabelElement)).not.toBeNull();
    const file = new File(['x'], 'f.jpg', { type: 'image/jpeg' });
    const input = planner().querySelector('input[type=file]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    buttons('SALVA_IN_PROGRAMMAZIONE', planner())[0].click();

    const save = http.expectOne(r => r.method === 'POST' && r.url.endsWith('/planned-events.php'));
    expect(save.request.body).toEqual(expect.objectContaining({ id: '', title: '', date: '' }));
    save.flush({ id: '9' });
    // flyer non riuscito: il nuovo tentativo modifica lo stesso evento
    http.expectOne(r => r.url.endsWith('/event-flyer.php?planned=9')).flush({ error: 'File troppo grande' }, { status: 413, statusText: 'X' });
    await render();
    buttons('SALVA_IN_PROGRAMMAZIONE', planner())[0].click();
    const retry = http.expectOne(r => r.method === 'POST' && r.url.endsWith('/planned-events.php'));
    expect(retry.request.body.id).toBe('9');
    retry.flush({ id: '9' });
    http.expectOne(r => r.url.endsWith('/event-flyer.php?planned=9')).flush({ flyerUrl: 'f.jpg' });
    await render();
    http.expectOne(isPlannerGet).flush(PLANNED);
    // il prossimo evento del sito non è stato toccato
    http.expectNone(r => r.url.endsWith('/update-event.php'));
  });

  it('chiede conferma prima di rendere un evento il Prossimo Evento, poi aggiorna la scheda', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    buttons('Rendi Prossimo Evento')[0].click();
    expect(confirmSpy.mock.calls[0][0]).toContain('"Attuale" torna in programmazione');
    http.expectNone(r => r.url.includes('promote='));

    confirmSpy.mockReturnValue(true);
    buttons('Rendi Prossimo Evento')[0].click();
    http.expectOne(r => r.method === 'POST' && r.url.endsWith('/planned-events.php?promote=7')).flush({ success: true });
    http.expectOne(r => r.url.endsWith('/get-event.php')).flush({ ...NEXT, title: 'Futuro' });
    http.expectOne(isPlannerGet).flush([{ ...NEXT, id: '10' }]);
    await render();
    expect((el().querySelector('#event-title') as HTMLInputElement).value).toBe('Futuro');
    expect(planner().textContent).toContain('Attuale');
    confirmSpy.mockRestore();
  });

  it('senza titolo o data non chiede conferma e spiega cosa manca', () => {
    const confirmSpy = vi.spyOn(window, 'confirm');
    buttons('Rendi Prossimo Evento')[1].click();
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(TestBed.inject(ToastService).toasts().some(t => t.message.includes('manca: titolo e data'))).toBe(true);
    confirmSpy.mockRestore();
  });

  it('con 10 eventi non si può aggiungerne un altro', async () => {
    const component = fixture.componentInstance as any;
    component.eventService.plannedEvents.set(Array.from({ length: 10 }, (_, i) => ({ ...PLANNED[0], id: String(i) })));
    await render();
    expect(buttons('Nuovo evento').length).toBe(0);
    expect(planner().textContent).toContain('limite raggiunto');
  });
});
