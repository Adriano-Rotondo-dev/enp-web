import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { NavbarComponent } from './navbar';

describe('Navbar', () => {
  let component: NavbarComponent;
  let fixture: ComponentFixture<NavbarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NavbarComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('il menu da telefono mostra la prossima serata e i social', async () => {
    component.toggleMenu();
    const http = TestBed.inject(HttpTestingController);
    const day = new Date(Date.now() + 7 * 86400000);
    const iso = day.toISOString().slice(0, 10);
    http.expectOne(r => r.url.endsWith('/get-event.php')).flush({
      id: '1', title: 'Serata di prova', date: `${iso}T00:00:00`, time: '22:00', location: '', address: '',
      description: '', price: 0, flyerUrl: null, lineup: []
    });
    await fixture.whenStable();
    const menu: HTMLElement = fixture.nativeElement.querySelector('#mobile-menu');
    const [y, m, d] = iso.split('-');
    expect(menu.textContent).toContain('Serata di prova');
    expect(menu.textContent).toContain(`${d}.${m}.${y}`);
    expect(menu.textContent).toContain('22:00');
    expect(menu.querySelector('a[aria-label="TikTok"] svg')).toBeTruthy();
    expect(menu.textContent).not.toContain('setlist');
  });

  it('senza prossima serata il riquadro non compare', async () => {
    component.toggleMenu();
    TestBed.inject(HttpTestingController).expectOne(r => r.url.endsWith('/get-event.php')).flush('x', { status: 500, statusText: 'err' });
    await fixture.whenStable();
    const menu: HTMLElement = fixture.nativeElement.querySelector('#mobile-menu');
    expect(menu.textContent).not.toContain('next_night');
    expect(menu.querySelector('a[aria-label="Instagram"] svg')).toBeTruthy();
  });
});
