import { Component, computed, effect, ElementRef, inject, linkedSignal, OnInit, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EventService } from '../../services/event.service';
import { EnpPhoto } from '../../models/event.model';
import { PHOTO_PAGE_SIZE, photoDisplayTitle } from '../../utils/photo-filename';
import { albumDate, albumSlug, photoAlbums, photoSlug } from '../../utils/albums';
import { InstagramIconComponent } from '../../components/instagram-icon/instagram-icon';
import { LoaderComponent } from '../../components/loader/loader';
import { AlbumCardComponent } from './album-card';
import { INSTAGRAM_URL } from '../../utils/links';

@Component({
  selector: 'app-archivio-foto',
  imports: [RouterLink, LoaderComponent, AlbumCardComponent, InstagramIconComponent],
  templateUrl: './archivio-foto.html',
  host: {
    // senza foto aperta non fanno nulla
    '(document:keydown.arrowleft)': 'prevPhoto()',
    '(document:keydown.arrowright)': 'nextPhoto()'
  }
})
export class ArchivioFotoComponent implements OnInit {
  instagramUrl = INSTAGRAM_URL;
  private eventService = inject(EventService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  // titolo della foto, o "{tipologia} {gg.mm.aaaa}" se manca
  photoTitle = photoDisplayTitle;

  // link per scaricare la foto aperta nel lightbox
  downloadUrl(photo: EnpPhoto): string {
    return this.eventService.photoDownloadUrl(photo.id);
  }

  // ─── LIGHTBOX ───
  selectedPhoto = signal<EnpPhoto | null>(null);
  private lightbox = viewChild<ElementRef<HTMLDialogElement>>('lightbox');
  private openLightbox = effect(() => this.lightbox()?.nativeElement.showModal());
  // foto intera arrivata: finché è false si vede il loader al posto della foto precedente
  fullLoaded = linkedSignal({ source: this.selectedPhoto, computation: () => false });
  // shortcut: scarica in anticipo la foto prima e dopo (~2 foto in più per foto aperta); se il traffico su Altervista diventa un problema, togliere questo effect
  private preloadNeighbours = effect(() => {
    const current = this.selectedPhoto();
    const list = this.photos();
    const idx = current ? list.findIndex(p => p.id === current.id) : -1;
    if (idx < 0 || list.length < 2) return;
    for (const delta of [1, -1]) new Image().src = list[(idx + delta + list.length) % list.length].url;
  });
  // ?foto= del link aperto: la foto si apre appena l'album è caricato
  private linkedPhoto: string | null = null;
  // l'indirizzo segue la foto aperta (?foto=slug), senza aggiungere voci alla cronologia
  private photoUrl = effect(() => {
    const photo = this.selectedPhoto();
    const list = this.photos();
    // le serate possono arrivare prima delle foto: senza attendere, l'album sembrerebbe vuoto
    if (this.loading() || !this.album()) return;
    const key = this.linkedPhoto;
    this.linkedPhoto = null;
    const linked = key ? list.find(p => photoSlug(p) === key) : undefined;
    if (linked) return this.selectedPhoto.set(linked);
    const foto = photo ? photoSlug(photo) : null;
    if (this.route.snapshot.queryParamMap.get('foto') !== foto) {
      this.router.navigate([], { relativeTo: this.route, queryParams: { foto }, replaceUrl: true });
    }
  });

  // foto già arrivate (o fallite): sulle altre resta il loader
  loaded = signal(new Set<number>());
  markLoaded(id: number) {
    this.loaded.update(ids => new Set(ids).add(id));
  }

  // ─── DATI ───
  allPhotos = this.eventService.photos;
  archiveEvents = this.eventService.archiveEvents;
  status = this.eventService.photosStatus;

  // ─── ALBUM ───
  // album aperto (/archivio-foto/:album): titolo_gg_mm_aaaa, o l'id dei vecchi link; null = elenco degli album
  albumKey = signal<string | null>(null);
  private allAlbums = computed(() => photoAlbums(this.archiveEvents(), this.allPhotos()));
  // nell'elenco solo le serate con almeno una foto
  albums = computed(() => this.allAlbums().filter(a => a.photos.length)); // l'album compare con la prima foto
  album = computed(() => {
    const key = this.albumKey();
    return this.allAlbums().find(a => albumSlug(a.event) === key || String(a.event.id) === key) ?? null;
  });
  albumDate = albumDate;
  // vecchi indirizzi (id o ?eventId=): appena l'album è trovato si passa a quello con titolo e data
  private fixUrl = effect(() => {
    const album = this.album();
    if (album && this.albumKey() !== albumSlug(album.event)) {
      this.router.navigate(['/archivio-foto', albumSlug(album.event)], { replaceUrl: true });
    }
  });
  // foto dell'album aperto, nell'ordine del backend
  photos = computed(() => this.album()?.photos ?? []);
  // serate ancora in caricamento: l'album non si può ancora cercare
  loading = computed(() => this.status() === 'loading' || this.eventService.archiveStatus() === 'loading');
  // senza foto o senza serate gli album non si possono costruire
  unavailable = computed(() => this.status() === 'unavailable' || this.eventService.archiveStatus() === 'unavailable');

  // ─── MOSTRA ALTRE ───
  // torna al primo blocco a ogni cambio di album
  visibleCount = linkedSignal({
    source: this.albumKey,
    computation: () => PHOTO_PAGE_SIZE
  });
  visiblePhotos = computed(() => this.photos().slice(0, this.visibleCount()));

  showMorePhotos() {
    this.visibleCount.update(n => n + PHOTO_PAGE_SIZE);
  }

  ngOnInit() {
    // dati già caricati in questa visita: niente richieste doppie tornando sulla pagina
    if (this.status() !== 'ready') this.eventService.loadPhotos().subscribe();
    if (this.eventService.archiveStatus() !== 'ready') this.eventService.loadArchiveEvents().subscribe();

    // vecchi link ?eventId= (prima degli album): aprono l'album, poi l'indirizzo si corregge da solo
    const oldId = this.route.snapshot.queryParamMap.get('eventId');
    this.linkedPhoto = this.route.snapshot.queryParamMap.get('foto');
    this.route.paramMap.subscribe(params => this.albumKey.set(params.get('album') ?? oldId));
  }

  // ─── LIGHTBOX ───
  openPhoto(photo: EnpPhoto) {
    this.selectedPhoto.set(photo);
  }

  closePhoto() {
    this.selectedPhoto.set(null);
  }

  // telefono: menu di condivisione; PC: copia il link (dentro il dialog un toast resterebbe sotto)
  shareLabel = signal('Condividi');
  async sharePhoto(photo: EnpPhoto) {
    const album = this.album();
    if (!album) return;
    const url = `${location.origin}/archivio-foto/${albumSlug(album.event)}?foto=${photoSlug(photo)}`;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ title: `${album.event.name} | Emo Night Palermo`, url }).catch(() => {}); // annullata dall'utente
      return;
    }
    const copied = await navigator.clipboard?.writeText(url).then(() => true, () => false);
    this.shareLabel.set(copied ? 'Link copiato' : 'Copia non riuscita');
    setTimeout(() => this.shareLabel.set('Condividi'), 2000);
  }

  nextPhoto() { this.stepPhoto(1); }
  prevPhoto() { this.stepPhoto(-1); }

  // scorre in cerchio: dopo l'ultima torna alla prima e viceversa
  private stepPhoto(delta: number) {
    const current = this.selectedPhoto();
    const list = this.photos();
    if (!current || !list.length) return;
    // se la foto aperta non è più nella lista, si riparte dalla prima
    const idx = list.findIndex(p => p.id === current.id);
    this.selectedPhoto.set(idx < 0 ? list[0] : list[(idx + delta + list.length) % list.length]);
  }
}