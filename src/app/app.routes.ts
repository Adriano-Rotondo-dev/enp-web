import { Routes } from '@angular/router';
import { HomeComponent } from './components/home/home'; 
import { ArchivioFotoComponent } from './pages/archivio-foto/archivio-foto';
import { ArchivioEventiComponent } from './pages/archivio-eventi/archivio-eventi';
import { ChiSiamoComponent } from './pages/chi-siamo/chi-siamo';
import{ ProssimoEventoComponent } from './pages/prossimo-evento/prossimo-evento'
import { ContactsComponent } from './components/contacts/contacts';
import { BackstageComponent } from './components/backstage/backstage';
import { NotFoundComponent } from './components/not-found/not-found';
import { authGuard } from './auth-guard';
import { PrivacyPolicyComponent } from './pages/privacy-policy/privacy-policy';

export const routes: Routes = [
  { path: '', title: 'Emo Night Palermo', component: HomeComponent },
  { path: 'prossimo-evento', title: 'Prossimo evento | Emo Night Palermo', component: ProssimoEventoComponent },
  { path: 'archivio-foto', title: 'Foto delle serate | Emo Night Palermo', component: ArchivioFotoComponent },
  { path: 'archivio-foto/:album', title: 'Foto delle serate | Emo Night Palermo', component: ArchivioFotoComponent },
  { path: 'archivio-eventi', title: 'Serate passate | Emo Night Palermo', component: ArchivioEventiComponent },
  { path: 'chi-siamo', title: 'Chi siamo | Emo Night Palermo', component: ChiSiamoComponent },
  { path: 'contact-us', title: 'Contatti | Emo Night Palermo', component: ContactsComponent},
  { path: 'backstage', title: 'Backstage | Emo Night Palermo', component: BackstageComponent, data: { noindex: true } },
  { path: 'legal', title: 'Privacy policy | Emo Night Palermo', component: PrivacyPolicyComponent, data: { noindex: true } },

  //protected routes
  { path: 'backstage/m4N4g3_eNP-v1_01_01_d4shB04Rd_',
    title: 'Dashboard | Emo Night Palermo',
    loadComponent: () => import ('./pages/dashboard/dashboard').then(m => m.DashboardComponent),
    canActivate: [authGuard],
    data: { noindex: true }
   },

//ERROR HANDLING AND REDIRECT 
  { path: 'm4N4g3_eNP-v1_01_01_d4shB04Rd_', redirectTo: '/backstage', pathMatch:'full'},
  { path: '404', title: 'Pagina non trovata | Emo Night Palermo', component: NotFoundComponent, data: { noindex: true } },
  { path: '**', redirectTo: '404' }
]