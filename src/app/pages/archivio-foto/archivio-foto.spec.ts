import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';

import { ArchivioFotoComponent } from './archivio-foto';
import { ArchiveEvent, EnpPhoto } from '../../models/event.model';
import { albumSlug, photoSlug } from '../../utils/albums';
import { EventService } from '../../services/event.service';

const PHOTOS: EnpPhoto[] = [
  { id: 1, url: 'a', title: '', tag: 'Crowd', eventTypeId: 1, eventTypePrefix: 'EMONIGHT', eventTypeLabel: 'Emo Night', eventDay: '2026-10-17', archiveEventId: 5 },
  { id: 2, url: 'b', title: 'Xmas', tag: '', eventTypeId: 2, eventTypePrefix: 'EMOXMAS', eventTypeLabel: 'Emo Xmas Night', eventDay: '2025-12-24', archiveEventId: 6 },
  { id: 3, url: 'c', title: null, tag: null, eventTypeId: null, eventTypePrefix: null, eventTypeLabel: null, eventDay: null, archiveEventId: null }
];

const EVENTS: ArchiveEvent[] = [
  { id: 5, vol: 'VOL. 12', name: 'EMO NIGHT', date: '17 OTT', description: '', posterUrl: '', eventDay: '2026-10-17' },
  { id: 6, vol: 'VOL. 7', name: 'XMAS NIGHT', date: '24 DIC', description: '', posterUrl: '', eventDay: '2025-12-24' },
  { id: 7, vol: 'VOL. 6', name: 'SENZA FOTO', date: '1 OTT', description: '', posterUrl: '', eventDay: '2025-10-01' }
];

// jsdom non ha i dialog modali
HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
HTMLDialogElement.prototype.close ??= function () { this.open = false; this.dispatchEvent(new Event('close')); };

describe('ArchivioFotoComponent', () => {
  let component: ArchivioFotoComponent;
  let fixture: ComponentFixture<ArchivioFotoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ArchivioFotoComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ArchivioFotoComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('mostra le foto dell\'album a blocchi di 48 e riparte dal primo blocco cambiando album', () => {
    component.archiveEvents.set([EVENTS[0], EVENTS[1]]);
    component.allPhotos.set(Array.from({ length: 100 }, (_, i) => ({ id: i + 1, url: `u${i}`, archiveEventId: i < 99 ? 5 : 6 })));
    component.albumKey.set('emonight_17_10_2026');
    expect(component.visiblePhotos().length).toBe(48);
    component.showMorePhotos();
    component.showMorePhotos();
    expect(component.visiblePhotos().length).toBe(99);
    component.albumKey.set('xmasnight_24_12_2025');
    expect(component.visiblePhotos().length).toBe(1);
    component.albumKey.set('emonight_17_10_2026');
    expect(component.visiblePhotos().length).toBe(48);
  });

  it('mostra solo le serate con foto, dalla più recente, e nasconde le foto senza serata', async () => {
    const service = TestBed.inject(EventService);
    service.photosStatus.set('ready');
    service.archiveStatus.set('ready');
    component.archiveEvents.set(EVENTS);
    component.allPhotos.set(PHOTOS);
    await fixture.whenStable();
    expect(component.albums().map(a => a.event.id)).toEqual([5, 6]);
    const el: HTMLElement = fixture.nativeElement;
    const links = [...el.querySelectorAll('app-album-card a')];
    expect(links.map(a => a.getAttribute('href'))).toEqual(['/archivio-foto/emonight_17_10_2026', '/archivio-foto/xmasnight_24_12_2025']);
    expect(el.textContent).toContain('EMO NIGHT');
    expect(el.textContent).toContain('17.10.2026');
    expect(el.querySelector('select')).toBeNull(); // niente filtri sul sito
  });

  it('se le serate non arrivano mostra galleria non disponibile, non "foto in arrivo"', async () => {
    const service = TestBed.inject(EventService);
    service.photosStatus.set('ready');
    service.archiveStatus.set('unavailable');
    component.allPhotos.set(PHOTOS);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Galleria momentaneamente non disponibile');
    expect(el.textContent).not.toContain('in arrivo');
  });

  it('album aperto: titolo, data e foto della serata; album vuoto o inesistente', async () => {
    const service = TestBed.inject(EventService);
    service.photosStatus.set('ready');
    service.archiveStatus.set('ready');
    component.archiveEvents.set(EVENTS);
    component.allPhotos.set(PHOTOS);
    component.albumKey.set('xmasnight_24_12_2025');
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('h2')?.textContent).toContain('XMAS NIGHT');
    expect(el.textContent).toContain('24.12.2025 · 1 foto');
    expect(component.photos().map(p => p.id)).toEqual([2]);
    component.albumKey.set('senzafoto_01_10_2025');
    await fixture.whenStable();
    expect(el.textContent).toContain('Foto in arrivo!');
    expect(el.querySelector('h2')?.nextElementSibling?.textContent?.trim()).toBe('01.10.2025');
    expect(el.querySelector('app-loader')).not.toBeNull();
    expect(el.querySelector('a[href="https://www.instagram.com/emonightpalermo"]')?.textContent).toContain('Controlla sul nostro Instagram!');
    component.albumKey.set('nonesiste_01_01_2000');
    await fixture.whenStable();
    expect(el.textContent).toContain('// Album non trovato');
  });

  it('sopra ogni foto resta il loader finché l\'immagine non è arrivata', async () => {
    TestBed.inject(EventService).photosStatus.set('ready');
    TestBed.inject(EventService).archiveStatus.set('ready');
    component.archiveEvents.set(EVENTS);
    component.albumKey.set('emonight_17_10_2026');
    component.allPhotos.set([PHOTOS[0], { ...PHOTOS[1], archiveEventId: 5 }]);
    fixture.detectChanges();
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('app-loader').length).toBe(2);
    el.querySelector('img')!.dispatchEvent(new Event('load'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(el.querySelectorAll('app-loader').length).toBe(1);
  });

  it('il lightbox scorre in cerchio tra le foto dell\'album e riparte dalla prima se la foto non è più in lista', () => {
    component.archiveEvents.set(EVENTS);
    component.allPhotos.set(PHOTOS.map(p => ({ ...p, archiveEventId: 5 })));
    component.albumKey.set('emonight_17_10_2026');
    component.openPhoto(PHOTOS[2]);
    component.nextPhoto();
    expect(component.selectedPhoto()?.id).toBe(1);
    component.prevPhoto();
    expect(component.selectedPhoto()?.id).toBe(3);
    component.allPhotos.set(PHOTOS);
    component.nextPhoto();
    expect(component.selectedPhoto()?.id).toBe(1);
  });

  it('la griglia usa la miniatura, si apre con un pulsante e si scorre con le frecce', async () => {
    TestBed.inject(EventService).photosStatus.set('ready');
    TestBed.inject(EventService).archiveStatus.set('ready');
    component.archiveEvents.set(EVENTS);
    component.albumKey.set('emonight_17_10_2026');
    component.allPhotos.set([{ ...PHOTOS[0], thumbUrl: 'piccola' }, { ...PHOTOS[1], archiveEventId: 5 }]);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect([...el.querySelectorAll('img:not(app-loader img)')].map(i => i.getAttribute('src'))).toEqual(['piccola', 'b']);

    const arrow = (key: string) => document.dispatchEvent(new KeyboardEvent('keydown', { key }));
    arrow('ArrowRight');
    expect(component.selectedPhoto()).toBeNull();
    el.querySelector<HTMLButtonElement>('button[aria-label^="Apri la foto"]')!.click();
    await fixture.whenStable();
    const dialog = el.querySelector('dialog')!;
    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('img')!.getAttribute('src')).toBe('a');
    arrow('ArrowRight');
    expect(component.selectedPhoto()?.id).toBe(2);
    arrow('ArrowLeft');
    expect(component.selectedPhoto()?.id).toBe(1);
    dialog.close();
    await fixture.whenStable();
    expect(el.querySelector('dialog')).toBeNull();
  });

  it('cambiando foto nasconde la precedente e mostra il loader finché la nuova non è arrivata', async () => {
    component.archiveEvents.set(EVENTS);
    component.allPhotos.set(PHOTOS.map(p => ({ ...p, archiveEventId: 5 })));
    component.albumKey.set('emonight_17_10_2026');
    component.openPhoto(PHOTOS[0]);
    fixture.detectChanges();
    await fixture.whenStable();
    const dialog = (): HTMLDialogElement => fixture.nativeElement.querySelector('dialog');
    const img = () => dialog().querySelector<HTMLImageElement>('img:not(app-loader img)')!;
    expect(dialog().querySelector('app-loader')).not.toBeNull();
    img().dispatchEvent(new Event('load'));
    await fixture.whenStable();
    expect(dialog().querySelector('app-loader')).toBeNull();
    expect(img().classList).not.toContain('invisible');
    component.nextPhoto();
    await fixture.whenStable();
    expect(img().getAttribute('src')).toBe('b');
    expect(img().classList).toContain('invisible');
    expect(dialog().querySelector('app-loader')).not.toBeNull();
  });

  it('nel lightbox mostra il pulsante per scaricare la foto', async () => {
    component.archiveEvents.set(EVENTS);
    component.allPhotos.set(PHOTOS);
    component.albumKey.set('xmasnight_24_12_2025');
    component.openPhoto(PHOTOS[1]);
    fixture.detectChanges();
    await fixture.whenStable();
    const link: HTMLAnchorElement | null = fixture.nativeElement.querySelector('a[download]');
    expect(link?.textContent?.trim()).toBe('Vuoi scaricare la foto e ripubblicarla? Clicca qui!');
    expect(link?.getAttribute('href')).toMatch(/\/photos\/download\.php\?id=2$/);
  });

  it('usa tipologia e data come titolo di ripiego', () => {
    expect(component.photoTitle(PHOTOS[0])).toBe('Emo Night 17.10.2026');
    expect(component.photoTitle(PHOTOS[1])).toBe('Xmas');
    expect(component.photoTitle(PHOTOS[2])).toBe('');
  });
});

describe('ArchivioFotoComponent - indirizzi degli album', () => {
  async function open(params: Record<string, string>, query: Record<string, string> = {}, photosReady = true) {
    await TestBed.configureTestingModule({
      imports: [ArchivioFotoComponent],
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap(params)), snapshot: { queryParamMap: convertToParamMap(query) } } }
      ]
    }).compileComponents();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const service = TestBed.inject(EventService);
    service.archiveEvents.set(EVENTS);
    service.archiveStatus.set('ready');
    service.photosStatus.set(photosReady ? 'ready' : 'loading');
    if (photosReady) service.photos.set([SHARED]);
    const fixture = TestBed.createComponent(ArchivioFotoComponent);
    await fixture.whenStable();
    return { component: fixture.componentInstance, fixture, navigate };
  }
  const SHARED: EnpPhoto = { ...PHOTOS[1], url: 'https://x/uploads/photos/photo_9e2e82ce95a26c45.jpg' };
  const photoUrl = (foto: string | null) => expect.objectContaining({ queryParams: { foto }, replaceUrl: true });

  it('lo slug della foto sono 8 caratteri del nome casuale del file', () => {
    expect(photoSlug(SHARED)).toBe('9e2e82ce');
  });

  it('il link ?foto= apre l\'album con quella foto già aperta', async () => {
    const { component, navigate } = await open({ album: 'xmasnight_24_12_2025' }, { foto: '9e2e82ce' });
    expect(component.selectedPhoto()?.id).toBe(2);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('il link ?foto= funziona anche se le foto arrivano dopo le serate', async () => {
    const { component, fixture, navigate } = await open({ album: 'xmasnight_24_12_2025' }, { foto: '9e2e82ce' }, false);
    const service = TestBed.inject(EventService);
    service.photos.set([SHARED]);
    service.photosStatus.set('ready');
    await fixture.whenStable();
    expect(component.selectedPhoto()?.id).toBe(2);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('una foto che non esiste più apre solo l\'album e toglie ?foto=', async () => {
    const { component, navigate } = await open({ album: 'xmasnight_24_12_2025' }, { foto: 'eliminata' });
    expect(component.selectedPhoto()).toBeNull();
    expect(navigate).toHaveBeenCalledWith([], photoUrl(null));
  });

  it('aprendo una foto l\'indirizzo prende il suo slug', async () => {
    const { component, fixture, navigate } = await open({ album: 'xmasnight_24_12_2025' });
    component.openPhoto(SHARED);
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledWith([], photoUrl('9e2e82ce'));
  });

  it('titolo tutto unito + _gg_mm_aaaa, senza accenti e simboli', () => {
    expect(albumSlug({ ...EVENTS[0], name: 'EMO XMAS NIGHT : Nu Metal Edition', eventDay: '2026-12-11' })).toBe('emoxmasnightnumetaledition_11_12_2026');
    expect(albumSlug({ ...EVENTS[0], name: "MTV 2000'S Night & Più", eventDay: '2026-10-17' })).toBe('mtv2000snightpiu_17_10_2026');
    expect(albumSlug({ ...EVENTS[0], eventDay: null })).toBe('emonight_5'); // senza data resta l'id
  });

  it('apre l\'album dal suo indirizzo senza cambiare URL', async () => {
    const { component, navigate } = await open({ album: 'xmasnight_24_12_2025' });
    expect(component.album()?.event.id).toBe(6);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('i vecchi link con il numero portano all\'indirizzo nuovo', async () => {
    const { navigate } = await open({ album: '6' });
    expect(navigate).toHaveBeenCalledWith(['/archivio-foto', 'xmasnight_24_12_2025'], { replaceUrl: true });
  });

  it('anche i vecchi link ?eventId=', async () => {
    const { navigate } = await open({}, { eventId: '5' });
    expect(navigate).toHaveBeenCalledWith(['/archivio-foto', 'emonight_17_10_2026'], { replaceUrl: true });
  });
});
