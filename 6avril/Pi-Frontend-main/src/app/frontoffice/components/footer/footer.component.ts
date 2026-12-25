import { Component } from '@angular/core';
import { Observable } from 'rxjs';
import { ConfigService, AppSetting } from '../../../shared/services/config.service';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.css']
})
export class FooterComponent {
  currentYear = new Date().getFullYear();
  settings$: Observable<AppSetting | null>;

  constructor(private configService: ConfigService) {
    this.settings$ = this.configService.settings$;
  }

  socialLinks = [
    { name: 'facebook', icon: 'fab fa-facebook-f', url: '#' },
    { name: 'twitter', icon: 'fab fa-twitter', url: '#' },
    { name: 'instagram', icon: 'fab fa-instagram', url: '#' },
    { name: 'linkedin', icon: 'fab fa-linkedin-in', url: '#' }
  ];

  footerLinks: { [key: string]: { label: string; url: string }[] } = {
    company: [
      { label: 'About Us', url: '/about' },
      { label: 'Careers', url: '/careers' },
      { label: 'Press', url: '/press' },
      { label: 'Blog', url: '/blog' }
    ],
    support: [
      { label: 'Help Center', url: '/help' },
      { label: 'Contact Us', url: '/contact' },
      { label: 'FAQs', url: '/faqs' },
      { label: 'Privacy Policy', url: '/privacy' }
    ],
    partners: [
      { label: 'Bus Operators', url: '/partners/operators' },
      { label: 'Affiliates', url: '/partners/affiliates' },
      { label: 'Submit Partnership', url: '/partners/submit' }
    ]
  };
}
