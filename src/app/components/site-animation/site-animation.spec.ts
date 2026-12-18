import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { Router, provideRouter } from '@angular/router';
import { SiteAnimationComponent } from './site-animation';

@Component({ template: '' })
class EmptyPage {}

describe('SiteAnimationComponent', () => {
  it('neve sulle pagine pubbliche, niente in backstage', async () => {
    TestBed.configureTestingModule({
      imports: [SiteAnimationComponent],
      providers: [
        provideRouter([{ path: 'chi-siamo', component: EmptyPage }, { path: 'backstage', component: EmptyPage }]),
        provideHttpClient(), provideHttpClientTesting()
      ]
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/chi-siamo');
    const fixture = TestBed.createComponent(SiteAnimationComponent);
    const day = new Date(Date.now() + 5 * 86400000).toISOString();
    TestBed.inject(HttpTestingController).expectOne(r => r.url.endsWith('/get-event.php')).flush({
      id: '1', title: 'Xmas', date: day, time: '', location: '', address: '', description: '', price: 0,
      lineup: [], eventTypePrefix: 'EMOXMAS', theme: 'auto', animations: true
    });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('.particle.snow').length).toBe(28);

    await router.navigateByUrl('/backstage');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('.particle').length).toBe(0);
  });
});
