import { Component } from '@angular/core';
import { InstagramIconComponent } from '../../components/instagram-icon/instagram-icon';
import { INSTAGRAM_URL } from '../../utils/links';

@Component({
  selector: 'app-chi-siamo',
  imports: [InstagramIconComponent],
  templateUrl: './chi-siamo.html',
})
export class ChiSiamoComponent {
  instagramUrl = INSTAGRAM_URL;

}
