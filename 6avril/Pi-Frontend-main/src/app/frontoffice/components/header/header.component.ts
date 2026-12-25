import { Component, OnInit, HostListener } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { ThemeService } from '../../../shared/services/theme.service';
import { AuthService, User } from '../../../shared/services/auth.service';
import { ConfigService, AppSetting } from '../../../shared/services/config.service';
import { CustomTranslationService } from '../../../shared/services/custom-translation.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent implements OnInit {
  isCollapsed = true;
  isScrolled = false;
  isDarkMode = false;
  isLoggedIn = false;
  showProfileMenu = false;
  currentUserId: string | null = null;
  showLangMenu = false;
  isDriver = false;

  currentUser: User | null = null;
  settings$!: Observable<AppSetting | null>;
  
  navLinks = [
    { path: '/home',               label: 'Home'            },
    { path: '/fleet',              label: 'Book Ticket'     },
    { path: '/fleet/track-trip',   label: 'Track Trip'      },
    { path: '/forum',              label: 'Forum'           },
    { path: '/complaints',         label: 'Complaints'      },
    { path: '/payment/history',    label: 'Payment History' }
  ];

  constructor(
    private router: Router,
    private themeService: ThemeService,
    private authService: AuthService,
    private configService: ConfigService,
    private translationService: CustomTranslationService
  ) {
    this.settings$ = this.configService.settings$;
  }

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.isLoggedIn = !!user;
      this.currentUser = user;
      if (user) {
        this.currentUserId = user.id;
        this.isDriver = user.role?.toUpperCase() === 'DRIVER';
      } else {
        this.currentUserId = null;
        this.isDriver = false;
      }
    });

    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.isCollapsed = true;
      this.showProfileMenu = false;
      this.showLangMenu = false;
    });

    this.handleScroll();

    this.themeService.isDarkMode$.subscribe(isDark => {
      this.isDarkMode = isDark;
    });

    // Sync login + role from localStorage as fallback
    const storedUser = localStorage.getItem('user_data');
    if (storedUser) {
      try {
        const u = JSON.parse(storedUser);
        this.isLoggedIn = true;
        this.isDriver = u.role?.toUpperCase() === 'DRIVER';
        this.currentUser ??= u as User;
      } catch { }
    }
  }

  @HostListener('window:scroll', [])
  onWindowScroll() {
    this.handleScroll();
  }

  private handleScroll() {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    this.isScrolled = scrollTop > 50;
  }

  toggleDarkMode() {
    this.themeService.toggleDarkMode();
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/home']);
  }

  changeLanguage(lang: string) {
    this.translationService.setLanguage(lang);
    this.showLangMenu = false;
  }

  getProfilePicUrl(): string {
    if (this.currentUser?.profilePic) {
      return `${environment.apiBaseUrl}${this.currentUser.profilePic}`;
    }
    return 'assets/images/avatar.jpg';
  }
}
