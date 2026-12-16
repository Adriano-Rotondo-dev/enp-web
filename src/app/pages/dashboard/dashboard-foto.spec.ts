import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { DashboardFotoComponent } from './dashboard-foto';
import { EnpPhoto, EventType } from '../../models/event.model';
import { ToastService } from '../../services/toast.service';

const TYPES: EventType[] = [
  { id: 1, prefix: 'EMONIGHT', label: 'Emo Night', archiveCount: 1, photoCount: 3 },
  { id: 2, prefix: 'EMOXMAS', label: 'Emo Xmas Night', archiveCount: 0, photoCount: 0 }
];

const file = (name: string) => new File(['x'], name, { type: 'image/jpeg' });

describe('Dashboard - foto', () => {
  let component: DashboardFotoComponent;
  let fixture: ComponentFixture<DashboardFotoComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardFotoComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardFotoComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  const render = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
  };

  it('segnala un\'eliminazione non riuscita', () => {
    const toast = TestBed.inject(ToastService);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    component.deletePhoto(7);
    http.expectOne(r => r.url.includes('/photos/delete.php')).flush({ error: 'Foto non trovata' }, { status: 404, statusText: 'Not Found' });
    expect(toast.toasts().some(t => t.message === 'Foto non trovata')).toBe(true);
  });

  it('modifica una foto e invia i nuovi metadati al backend', () => {
    const photo = { id: 7, url: 'https://x/p.webp', title: 'Vecchio', tag: 'Crowd', eventDate: '', author: '', archiveEventId: null };
    component.startEditPhoto(photo);
    component.editingPhoto()!.title = 'Nuovo titolo';
    component.editingPhoto()!.archiveEventId = 16;
    component.editingPhoto()!.eventTypeId = 2;
    component.editingPhoto()!.eventDay = '2025-12-24';
    component.savePhotoEdit();

    const req = http.expectOne(r => r.url.endsWith('/photos/update.php'));
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toContain('title=Nuovo+titolo');
    expect(req.request.body).toContain('archiveEventId=16');
    expect(req.request.body).toContain('eventTypeId=2');
    expect(req.request.body).toContain('eventDay=2025-12-24');
    req.flush({ success: true });
    expect(component.editingPhoto()).toBeNull();
  });

  it('salva una foto anche senza titolo e tag', () => {
    component.startEditPhoto({ id: 7, url: 'https://x/p.webp', title: null, tag: null, archiveEventId: null });
    component.savePhotoEdit();
    const req = http.expectOne(r => r.url.endsWith('/photos/update.php'));
    expect(req.request.body).toContain('title=&tag=&');
    req.flush({ success: true });
    expect(component.editingPhoto()).toBeNull();
  });

  it('scegliendo la serata completa tipologia e data vuote', () => {
    component.archiveEvents.set([
      { id: 5, vol: 'VOL. 9', name: 'X', date: '', description: '', posterUrl: '', eventTypeId: 1, eventDay: '2026-10-17' }
    ]);
    component.startEditPhoto({ id: 7, url: 'u', archiveEventId: null });
    component.onEditPhotoEventChange(5);
    expect(component.editingPhoto()).toEqual(expect.objectContaining({ archiveEventId: 5, eventTypeId: 1, eventDay: '2026-10-17' }));
  });

  describe('gestione foto', () => {
    const many = (n: number, extra: Partial<EnpPhoto> = {}): EnpPhoto[] =>
      Array.from({ length: n }, (_, i) => ({ id: i + 1, url: `u${i}`, archiveEventId: i % 2 ? null : 5, ...extra }));

    it('mostra le foto non collegate', () => {
      component.photos.set(many(10));
      expect(component.unlinkedCount()).toBe(5);
      component.openPhotoAlbum('non-collegate');
      expect(component.filteredPhotos().every(p => p.archiveEventId == null)).toBe(true);
      expect(component.filteredPhotos().length).toBe(5);
    });

    it('in "Tutte le foto" filtra per tipologia e giorno; un album mostra solo le sue foto', () => {
      component.photos.set([
        { id: 1, url: 'a', eventTypeId: 1, eventDay: '2026-10-17', archiveEventId: 5 },
        { id: 2, url: 'b', eventTypeId: 1, eventDay: '2026-10-18', archiveEventId: null },
        { id: 3, url: 'c', eventTypeId: 2, eventDay: '2026-10-17', archiveEventId: 6 }
      ]);
      component.openPhotoAlbum('tutte');
      component.setPhotoFilter('type', 1);
      expect(component.filteredPhotos().map(p => p.id)).toEqual([1, 2]);
      component.setPhotoFilter('day', '2026-10-17');
      expect(component.filteredPhotos().map(p => p.id)).toEqual([1]);
      component.openPhotoAlbum(6);
      expect(component.filteredPhotos().map(p => p.id)).toEqual([3]);
      component.openPhotoAlbum(null);
      expect(component.filteredPhotos()).toEqual([]);
    });

    it('mostra le foto a blocchi di 48', () => {
      component.photos.set(many(100));
      component.openPhotoAlbum('tutte');
      expect(component.visiblePhotos().length).toBe(48);
      component.showMorePhotos();
      expect(component.visiblePhotos().length).toBe(96);
      component.showMorePhotos();
      expect(component.visiblePhotos().length).toBe(100);
      // cambiando filtro si riparte dal primo blocco
      component.openPhotoAlbum('non-collegate');
      expect(component.visibleCount()).toBe(48);
    });

    it('un album per serata, anche senza foto, nell\'ordine dell\'archivio', () => {
      component.archiveEvents.set([
        { id: 6, vol: 'VOL. 2', name: 'B', date: '', description: '', posterUrl: '' },
        { id: 5, vol: 'VOL. 1', name: 'A', date: '', description: '', posterUrl: '' }
      ]);
      component.photos.set(many(4));
      expect(component.albums().map(a => [a.event.id, a.photos.length])).toEqual([[6, 0], [5, 2]]);
    });

    it('"Seleziona tutto" prende tutte le foto dell\'album ed elimina solo le selezionate', async () => {
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      component.photos.set(many(100, { archiveEventId: 5 }));
      component.openPhotoAlbum(5);
      component.toggleSelectAll();
      expect(component.selected().size).toBe(100); // anche oltre le 48 mostrate
      component.toggleSelectAll();
      expect(component.selected().size).toBe(0);
      component.toggleSelected(2);
      component.toggleSelected(7);
      component.deleteSelected();
      // una richiesta alla volta
      const first = http.expectOne(r => r.url.endsWith('/photos/delete.php?id=2'));
      http.expectNone(r => r.url.endsWith('/photos/delete.php?id=7'));
      expect(component.bulk()).toEqual({ text: 'Eliminazione', color: 'red', done: 0, total: 2 });
      first.flush({ success: true });
      http.expectOne(r => r.url.endsWith('/photos/delete.php?id=7')).flush({ success: true });
      expect(component.bulk()).toBeNull();
      expect(component.selected().size).toBe(0);
      expect(component.photos().length).toBe(98);
    });

    it('STOP: finisce la foto in corso e non ne elimina altre', () => {
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      component.photos.set(many(3, { archiveEventId: 5 }));
      component.openPhotoAlbum(5);
      component.toggleSelectAll();
      component.deleteSelected();
      component.stopBulkAction();
      http.expectOne(r => r.url.endsWith('/photos/delete.php?id=1')).flush({ success: true });
      http.expectNone(r => r.url.includes('/photos/delete.php'));
      expect(component.bulk()).toBeNull();
      expect([...component.selected()]).toEqual([2, 3]);
      expect(component.photos().length).toBe(2);
    });

    it('collega le foto selezionate a un\'altra serata, una alla volta, completando tipologia e data', () => {
      component.archiveEvents.set([{ id: 6, vol: 'VOL. 2', name: 'B', date: '', description: '', posterUrl: '', eventTypeId: 3, eventDay: '2026-11-21' }]);
      component.photos.set(many(3, { archiveEventId: 5 }));
      component.openPhotoAlbum(5);
      component.toggleSelected(1);
      component.toggleSelected(3);
      component.moveTo.set(6);
      component.moveSelected();
      const first = http.expectOne(r => r.url.endsWith('/photos/update.php'));
      expect(first.request.body).toContain('id=1');
      expect(first.request.body).toContain('archiveEventId=6');
      expect(first.request.body).toContain('eventTypeId=3');
      expect(first.request.body).toContain('eventDay=2026-11-21');
      expect(component.bulk()).toEqual({ text: 'Collegamento', color: 'purple', done: 0, total: 2 });
      first.flush({ success: true });
      const second = http.expectOne(r => r.url.endsWith('/photos/update.php'));
      expect(second.request.body).toContain('id=3');
      second.flush({ success: true });
      expect(component.bulk()).toBeNull();
      expect(component.selected().size).toBe(0);
      http.expectOne(r => r.url.endsWith('/photos/get.php')); // ricarica VOL e nomi delle serate
      expect(component.filteredPhotos().map(p => p.id)).toEqual([2]);
    });

    it('senza serata scelta "Collega" non fa nulla; "Nessuna serata" scollega', () => {
      component.photos.set(many(1, { archiveEventId: 5 }));
      component.openPhotoAlbum(5);
      component.toggleSelected(1);
      component.moveSelected();
      http.expectNone(r => r.url.endsWith('/photos/update.php'));
      component.moveTo.set(null);
      component.moveSelected();
      expect(http.expectOne(r => r.url.endsWith('/photos/update.php')).request.body).toContain('archiveEventId=&');
    });

    it('si ferma al primo errore e lascia selezionate le foto non eliminate', () => {
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      const toast = TestBed.inject(ToastService);
      const error = vi.spyOn(toast, 'error');
      component.photos.set(many(3, { archiveEventId: 5 }));
      component.openPhotoAlbum(5);
      component.toggleSelectAll();
      component.deleteSelected();
      http.expectOne(r => r.url.endsWith('/photos/delete.php?id=1')).flush({ error: 'no' }, { status: 500, statusText: 'x' });
      http.expectNone(r => r.url.includes('/photos/delete.php'));
      expect(component.selected().size).toBe(3);
      expect(component.bulk()).toBeNull();
      expect(error).toHaveBeenCalled();
    });
  });

  describe('caricamento a lotti', () => {
    beforeEach(() => {
      component.eventTypes.set(TYPES);
      component.archiveEvents.set([
        { id: 5, vol: 'VOL. 9', name: 'Emo Night', date: '', description: '', posterUrl: '', eventTypeId: 1, eventDay: '2026-10-17' }
      ]);
    });

    it('scarta i file che non sono immagini e mostra l\'anteprima', () => {
      component.photos.set([{ id: 1, url: 'u', originalName: 'EMONIGHT-17102026-002.jpg' }]);
      component.addPendingFiles([
        file('EMONIGHT-17102026-001.jpg'), file('EMONIGHT-17102026-002.jpg'), file('EMOXMAS-24122025-001.png'),
        file('IMG_1.jpg'), file('note.txt'), file('.DS_Store')
      ]);
      expect(component.skippedFiles()).toBe(2);
      const rows = component.uploadPreview();
      expect(rows.length).toBe(4);
      expect(rows[0].parsed.conforme).toBe(true);
      expect(rows[0].serata?.id).toBe(5);
      expect(rows[1].giaCaricata).toBe(true);
      expect(rows[2].parsed.eventType?.prefix).toBe('EMOXMAS');
      expect(rows[2].serata).toBeNull();
      expect(rows[3].parsed.conforme).toBe(false);
      expect(component.uploadPreviewStats()).toEqual({ totale: 4, conformi: 3, collegate: 2, giaCaricate: 1, troppoGrandi: 0 });
    });

    it('segnala prima dell\'invio i file oltre 5 MB', () => {
      const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'EMONIGHT-17102026-003.jpg', { type: 'image/jpeg' });
      component.addPendingFiles([big, file('EMONIGHT-17102026-004.jpg')]);
      expect(component.uploadPreview().map(r => r.troppoGrande)).toEqual([true, false]);
      expect(component.uploadPreviewStats().troppoGrandi).toBe(1);
    });

    it('la serata scelta a mano vale per tutto il lotto', () => {
      component.addPendingFiles([file('IMG_1.jpg')]);
      component.uploadMeta.set({ archiveEventId: 5 });
      expect(component.uploadPreview()[0].serata?.id).toBe(5);
    });

    it('invia i file e mostra il riepilogo', () => {
      component.addPendingFiles([file('EMONIGHT-17102026-001.jpg'), file('IMG_1.jpg')]);
      component.startUpload();
      expect(component.isUploading()).toBe(true);
      http.expectOne(r => r.url.endsWith('/photos/upload.php'))
        .flush({ id: 1, url: 'u', parsed: true, autoLinked: true }, { status: 201, statusText: 'Created' });
      http.expectOne(r => r.url.endsWith('/photos/upload.php'))
        .flush({ error: 'Foto già caricata', existingId: 9 }, { status: 409, statusText: 'Conflict' });
      expect(component.isUploading()).toBe(false);
      expect(component.pendingFiles().length).toBe(0);
      expect(component.uploadSummary()?.caricate).toBe(1);
      expect(component.uploadSummary()?.duplicate).toBe(1);
    });

    it('salta i file già caricati e lo indica sul pulsante', async () => {
      component.photos.set([{ id: 1, url: 'u', originalName: 'EMONIGHT-17102026-002.jpg' }]);
      component.addPendingFiles([file('EMONIGHT-17102026-001.jpg'), file('EMONIGHT-17102026-002.jpg')]);
      expect(component.filesToSend().map(f => f.name)).toEqual(['EMONIGHT-17102026-001.jpg']);
      await render();
      const html: string = fixture.nativeElement.textContent;
      expect(html).toContain('PUSH_TO_GALLERY (1)');
      expect(html).toContain('1 già caricato verrà saltato');
      component.startUpload();
      http.expectOne(r => r.url.endsWith('/photos/upload.php'))
        .flush({ id: 2, url: 'u', parsed: true, autoLinked: false }, { status: 201, statusText: 'Created' });
      http.expectNone(r => r.url.endsWith('/photos/upload.php'));
      expect(component.uploadSummary()?.caricate).toBe(1);
      expect(component.uploadSummary()?.duplicate).toBe(1);
      expect(component.uploadSummary()?.nomiDuplicati).toEqual(['EMONIGHT-17102026-002.jpg']);
    });

    it('disabilita l\'invio se tutti i file sono già caricati', async () => {
      component.photos.set([{ id: 1, url: 'u', originalName: 'EMONIGHT-17102026-002.jpg' }]);
      component.addPendingFiles([file('EMONIGHT-17102026-002.jpg')]);
      await render();
      const btn = [...fixture.nativeElement.querySelectorAll('button')]
        .find((b: HTMLButtonElement) => b.textContent?.includes('PUSH_TO_GALLERY')) as HTMLButtonElement;
      expect(btn.disabled).toBe(true);
      expect(fixture.nativeElement.textContent).toContain('Tutti i file sono già caricati');
    });
  });
});
