import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { DashboardTemaComponent } from './dashboard-tema';
import { EventService } from '../../services/event.service';

describe('DashboardTemaComponent', () => {
  it('parte dai valori salvati e salva la scelta', async () => {
    TestBed.configureTestingModule({
      imports: [DashboardTemaComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    const service = TestBed.inject(EventService);
    const http = TestBed.inject(HttpTestingController);
    const fixtureLoading = TestBed.createComponent(DashboardTemaComponent);
    await fixtureLoading.whenStable();
    expect(fixtureLoading.nativeElement.querySelector('app-loader')).toBeTruthy(); // serata non ancora caricata
    service.nextEventStatus.set('ready');
    service.nextEvent.update(e => ({ ...e, theme: 'sakura', animations: false }));
    const fixture = TestBed.createComponent(DashboardTemaComponent);
    await fixture.whenStable();
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('#site-theme');
    const box: HTMLInputElement = fixture.nativeElement.querySelector('input[type=checkbox]');
    expect(select.value).toBe('sakura');
    expect(box.checked).toBe(false);
    expect(fixture.nativeElement.querySelector('aside')).toBeNull(); // animazioni spente: niente anteprima

    select.value = 'snow';
    select.dispatchEvent(new Event('change'));
    box.click();
    fixture.nativeElement.querySelector('button').click();
    const req = http.expectOne(r => r.url.endsWith('/site-theme.php'));
    expect(req.request.body).toEqual({ theme: 'snow', animations: true });
    req.flush({ success: true });
    expect(service.nextEvent().theme).toBe('snow');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('app-particles .particle.snow').length).toBe(28);
    expect(fixture.componentInstance.saving()).toBe(false);
  });
});
