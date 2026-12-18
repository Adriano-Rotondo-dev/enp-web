import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('noindex solo sulle rotte riservate, e sparisce cambiando pagina', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    const robots = () => document.querySelector("meta[name='robots']");
    for (const path of ['/backstage', '/legal', '/pagina-inesistente']) {
      await router.navigateByUrl(path);
      expect(robots()?.getAttribute('content')).toContain('noindex');
    }
    await router.navigateByUrl('/chi-siamo');
    expect(robots()).toBeNull();
    expect(document.title).toBe('Chi siamo | Emo Night Palermo');
  });

  it('torna in cima cambiando pagina, non aprendo una foto (?foto=)', async () => {
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    scroll.mockClear(); // spia condivisa con il test precedente
    TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/chi-siamo');
    expect(scroll).toHaveBeenCalledTimes(1);
    await router.navigateByUrl('/chi-siamo?foto=abc');
    await router.navigateByUrl('/chi-siamo');
    expect(scroll).toHaveBeenCalledTimes(1);
    await router.navigateByUrl('/legal');
    expect(scroll).toHaveBeenCalledTimes(2);
  });
});
