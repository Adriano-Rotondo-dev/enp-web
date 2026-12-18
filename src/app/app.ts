import { Component, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Meta } from '@angular/platform-browser';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators' //filtro per eventi router
import { NavbarComponent } from './components/navbar/navbar'; 
import { FooterComponent } from './components/footer/footer'; 
import { ToastComponent } from './components/toast/toast';
import { SiteAnimationComponent } from './components/site-animation/site-animation';
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent, FooterComponent, ToastComponent, SiteAnimationComponent],
  templateUrl: './app.html',
})
export class App {
  private router = inject(Router)
  private document = inject(DOCUMENT);
  private meta = inject(Meta);
  // host canonico del sito (apex, senza www)
  private readonly siteUrl = 'https://emonightpalermo.it';
  private lastPath = '';

  constructor(){
    //con il constructor ascoltiamo i cambi di route
    //ScrollToTop
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd)
    ).subscribe((event)=>{
      this.updateCanonical(event.urlAfterRedirects);
      this.updateRobots();
      // in cima solo cambiando pagina: con il solo ?foto= (foto aperta in galleria) si resta dove si è
      const path = event.urlAfterRedirects.split(/[?#]/)[0];
      if (path === this.lastPath) return;
      this.lastPath = path;
      // transizione smooth e non scattosa
      window.scrollTo({ top: 0, behavior: 'smooth' });
    })

  }

  // rotte con data.noindex: fuori dai motori di ricerca; sulle altre il tag si toglie
  private updateRobots() {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    if (route.data['noindex']) this.meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
    else this.meta.removeTag("name='robots'");
  }

  // canonical e og:url per ogni rotta, sempre sull'host canonico
  private updateCanonical(url: string) {
    const path = url.split(/[?#]/)[0];
    const href = this.siteUrl + path;
    let link = this.document.querySelector<HTMLLinkElement>("link[rel='canonical']");
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', href);
    this.meta.updateTag({ property: 'og:url', content: href });
  }
}
