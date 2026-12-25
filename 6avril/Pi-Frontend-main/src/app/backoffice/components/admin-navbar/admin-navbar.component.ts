import { Component, Output, EventEmitter, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ThemeService } from '../../../shared/services/theme.service';
import { AuthService, User } from '../../../shared/services/auth.service';
import { CustomTranslationService } from '../../../shared/services/custom-translation.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-admin-navbar',
  templateUrl: './admin-navbar.component.html',
  styleUrls: ['./admin-navbar.component.css']
})
export class AdminNavbarComponent {
  @Output() toggleSidebar = new EventEmitter<void>();

  pageTitle = 'Dashboard';
  notifications = [
    { id: 1, text: 'New booking received', time: '2 min ago', read: false },
    { id: 2, text: 'Maintenance scheduled', time: '1 hour ago', read: false },
    { id: 3, text: 'System update available', time: '3 hours ago', read: true }
  ];

  unreadCount = this.notifications.filter(n => !n.read).length;

  showNotifications = false;
  showProfileMenu = false;
  showLangMenu = false;
  isDarkMode = false;

  currentUser: User | null = null;

  constructor(
    private themeService: ThemeService,
    private authService: AuthService,
    private router: Router,
    private translationService: CustomTranslationService
  ) {}

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
    });

    this.themeService.isDarkMode$.subscribe(isDark => {
      this.isDarkMode = isDark;
    });
  }

  onToggle() {
    this.toggleSidebar.emit();
  }

  toggleDarkMode() {
    this.themeService.toggleDarkMode();
  }

  toggleNotifications() {
    this.showNotifications = !this.showNotifications;
    this.showProfileMenu = false;
  }

  toggleProfileMenu() {
    this.showProfileMenu = !this.showProfileMenu;
    this.showNotifications = false;
    this.showLangMenu = false;
  }

  changeLanguage(lang: string) {
    this.translationService.setLanguage(lang);
    this.showLangMenu = false;
  }

  closeAllDropdowns() {
    this.showNotifications = false;
    this.showProfileMenu = false;
    this.showLangMenu = false;
  }

  getProfilePicUrl(): string {
    if (this.currentUser?.profilePic) {
      return `${environment.apiBaseUrl}${this.currentUser.profilePic}`;
    }
    return 'assets/images/avatar.jpg';
  }

  goToProfile() {
    this.router.navigate(['/admin/profile']);
    this.showProfileMenu = false;
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/home']);
    this.showProfileMenu = false;
  }
}
