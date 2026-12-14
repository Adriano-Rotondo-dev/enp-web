import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { By } from '@angular/platform-browser';
import { DashboardArchivioComponent } from './dashboard-archivio';
import { ArchiveFormComponent } from './archive-form';
import { EventType } from '../../models/event.model';
import { EventService } from '../../services/event.service';

const TYPES: EventType[] = [
  { id: 1, prefix: 'EMONIGHT', label: 'Emo Night', archiveCount: 1, photoCount: 3 },
  { id: 2, prefix: 'EMOXMAS', label: 'Emo Xmas Night', archiveCount: 0, photoCount: 0 }
];

describe('Dashboard - tipologie evento', () => {
  let component: DashboardArchivioComponent;
  let fixture: ComponentFixture<DashboardArchivioComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardArchivioComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardArchivioComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
    component.eventTypes.set(TYPES);
  });

  it('converte il prefisso in maiuscolo e lo valida', () => {
    component.onNewTypePrefix('emo halloween');
    expect(component.newTypePrefix()).toBe('EMOHALLOWEEN');
    component.newTypeLabel.set('Emo Halloween Night');
    expect(component.canAddType()).toBe(true);

    component.onNewTypePrefix('emo-x');
    expect(component.newTypePrefixError()).toContain('A-Z');
    component.onNewTypePrefix('emonight');
    expect(component.newTypePrefixError()).toBe('Prefisso già esistente');
    expect(component.canAddType()).toBe(false);

    component.addEventType();
    http.expectNone(r => r.url.endsWith('/event-types/add.php'));
  });

  it('aggiunge una tipologia', () => {
    component.onNewTypePrefix('emoanime');
    component.newTypeLabel.set('Emo Anime Night');
    component.addEventType();
    const req = http.expectOne(r => r.url.endsWith('/event-types/add.php'));
    expect(req.request.body).toEqual({ prefix: 'EMOANIME', label: 'Emo Anime Night' });
    req.flush({ id: 3, prefix: 'EMOANIME', label: 'Emo Anime Night' }, { status: 201, statusText: 'Created' });
    expect(component.eventTypes().map(t => t.prefix)).toContain('EMOANIME');
    expect(component.newTypePrefix()).toBe('');
  });

  it('non elimina una tipologia in uso', () => {
    expect(component.typeInUse(TYPES[0])).toBe(true);
    component.deleteEventType(TYPES[0]);
    http.expectNone(r => r.url.includes('/event-types/delete.php'));
  });

  it('disabilita il pulsante di eliminazione e lo spiega', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const buttons = Array.from(el.querySelectorAll('aside li button')) as HTMLButtonElement[];
    const del = buttons.filter(b => b.textContent?.includes('DELETE'));
    expect(del[0].disabled).toBe(true);
    expect(del[1].disabled).toBe(false);
    expect(el.querySelector('#type-in-use-1')?.textContent).toContain('In uso');
  });

  it('durante il salvataggio copre con il loader solo il riquadro che si sta salvando', async () => {
    const render = async () => { fixture.detectChanges(); await fixture.whenStable(); };
    component.startEditType(TYPES[1]);
    component.editingTypeLabel.set('Emo Christmas');
    component.saveTypeEdit();
    await render();
    const el: HTMLElement = fixture.nativeElement;
    const overlays = el.querySelectorAll('app-loader.overlay');
    expect(overlays.length).toBe(1);
    expect(overlays[0].closest('aside')).not.toBeNull();
    http.expectOne(r => r.url.endsWith('/event-types/update.php')).flush({ id: 2, prefix: 'EMOXMAS', label: 'Emo Christmas' });
    await render();
    expect(el.querySelectorAll('app-loader.overlay').length).toBe(0);
  });

  it('rinomina una tipologia', () => {
    component.startEditType(TYPES[1]);
    component.editingTypeLabel.set('Emo Christmas');
    component.saveTypeEdit();
    const req = http.expectOne(r => r.url.endsWith('/event-types/update.php'));
    expect(req.request.body).toEqual({ id: 2, label: 'Emo Christmas' });
    req.flush({ id: 2, prefix: 'EMOXMAS', label: 'Emo Christmas' });
    expect(component.editingTypeId()).toBeNull();
    expect(component.eventTypes()[1].label).toBe('Emo Christmas');
  });
});

describe('Dashboard - inserimento manuale di una serata', () => {
  let component: DashboardArchivioComponent;
  let fixture: ComponentFixture<DashboardArchivioComponent>;
  let http: HttpTestingController;
  const el = () => fixture.nativeElement as HTMLElement;
  const render = async () => { fixture.detectChanges(); await fixture.whenStable(); };
  const serata = (id: number, vol: string) => ({ id, vol, name: 'X', date: '1 GEN', description: '', posterUrl: '' });
  // modulo della nuova serata: sempre montato, nascosto finché non si apre
  const editForm = () => fixture.debugElement.query(By.css('app-archive-form:not(#new-archive-form)')).componentInstance as ArchiveFormComponent;
  const newForm = () => fixture.debugElement.query(By.css('#new-archive-form')).componentInstance as ArchiveFormComponent;
  // il volume inviato al backend con il modulo com'è adesso
  const sentVol = () => {
    newForm().save();
    const req = http.expectOne(r => r.url.endsWith('/archive-events/add.php'));
    req.flush({ error: 'stop' }, { status: 400, statusText: 'Bad Request' });
    return JSON.parse(req.request.body.get('event')).vol;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardArchivioComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    fixture = TestBed.createComponent(DashboardArchivioComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    component.archiveEvents.set([serata(2, '14'), serata(1, 'VOL. 13')]);
    TestBed.inject(EventService).archiveStatus.set('ready');
    await render();
  });

  it('il modulo parte chiuso e si apre con "Aggiungi manualmente"', async () => {
    expect(el().querySelector('#new-archive-form')!.classList).toContain('hidden');
    const button = Array.from(el().querySelectorAll('button')).find(b => b.textContent?.includes('Aggiungi manualmente'))!;
    button.click();
    await render();
    expect(el().querySelector('#new-archive-form')!.classList).not.toContain('hidden');
    // ogni campo ha la sua spiegazione
    const described = Array.from(el().querySelectorAll('#new-archive-form [aria-describedby]'));
    expect(described.length).toBe(7);
    expect(described.every(f => el().querySelector('#' + f.getAttribute('aria-describedby'))?.textContent?.trim())).toBe(true);
  });

  it('aggiunge "VOL." al numero scritto; vuoto = volume successivo', async () => {
    component.showNewForm.set(true);
    await render();
    const input = el().querySelector('#new-archive-vol') as HTMLInputElement;
    expect(input.value + input.placeholder).toBe('');
    expect(sentVol()).toBe('VOL. 15');
    input.value = '20';
    input.dispatchEvent(new Event('input'));
    expect(sentVol()).toBe('VOL. 20');
    input.value = '0';
    input.dispatchEvent(new Event('input'));
    expect(sentVol()).toBe('VOL. 0');
  });

  it('con l\'archivio non caricato non inventa il volume', () => {
    TestBed.inject(EventService).archiveStatus.set('unavailable');
    expect(sentVol()).toBe('');
  });

  it('in modifica mostra solo il numero e salva con "VOL."', async () => {
    component.editingArchiveEvent.set(component.archiveEvents()[0]);
    await render();
    const input = el().querySelector('#edit-archive-vol') as HTMLInputElement;
    expect(input.value).toBe('14');
    input.value = '16';
    input.dispatchEvent(new Event('input'));
    expect(editForm().draft().vol).toBe('VOL. 16');
    // l'elenco cambia solo dopo il salvataggio
    expect(component.archiveEvents()[0].vol).toBe('14');
  });

  it('il poster scelto e poi annullato non finisce nella serata aperta dopo', async () => {
    component.editingArchiveEvent.set(component.archiveEvents()[0]);
    await render();
    editForm().posterFile = new File(['x'], 'poster-sbagliato.jpg');
    Array.from(el().querySelectorAll('button')).find(b => b.textContent?.includes('CANCEL'))!.click();
    await render();
    component.editingArchiveEvent.set(component.archiveEvents()[1]);
    await render();
    editForm().save();
    const req = http.expectOne(r => r.url.endsWith('/archive-events/update.php'));
    expect(req.request.body.get('file')).toBeNull();
    req.flush({ posterUrl: '', linkedPhotos: 0 });
    expect(component.editingArchiveEvent()).toBeNull();
  });
});
