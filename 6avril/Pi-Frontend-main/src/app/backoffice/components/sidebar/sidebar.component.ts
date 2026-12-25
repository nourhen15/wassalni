import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter, Observable } from 'rxjs';
import { ConfigService, AppSetting } from '../../../shared/services/config.service';

interface MenuItem {
  icon?: string;
  label: string;
  path?: string;
  key?: string;
  section?: string;
  expanded?: boolean;
  children?: MenuItem[];
}

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent {
  @Input() collapsed = false;
  @Output() toggle = new EventEmitter<void>();

  expandedMenus: { [key: string]: boolean } = {};

  menuItems: MenuItem[] = [
    { icon: 'fas fa-tachometer-alt', label: 'Dashboard', path: 'dashboard' },
    {
      icon: 'fas fa-cog',
      label: 'Settings',
      key: 'settings',
      expanded: true,
      children: [
        { icon: 'fas fa-building', label: 'Branding', path: 'settings', section: 'branding' },
        { icon: 'fas fa-palette', label: 'Visual', path: 'settings', section: 'visual' },
        { icon: 'fas fa-globe', label: 'Localization', path: 'settings', section: 'localization' }
      ]
    },
    { icon: 'fas fa-users', label: 'Users', path: 'users' },
    { icon: 'fas fa-bus', label: 'Fleet', path: 'fleet' },
    {
      icon: 'fas fa-credit-card', label: 'Billing', key: 'billing',
      children: [
        { label: 'Payments', path: 'billing/payments' },
        { label: 'Refunds', path: 'billing/refunds' },
        { label: 'Stats', path: 'billing/stats' }
      ]
    },
    { icon: 'fas fa-bell', label: 'Notifications', path: 'notifications' },
    { icon: 'fas fa-wrench', label: 'Maintenance', path: 'maintenance' },
    { icon: 'fas fa-ticket-alt', label: 'Bookings', path: 'bookings' },
    { icon: 'fas fa-exclamation-circle', label: 'Claims', path: 'claims' },
    { icon: 'fas fa-comments', label: 'Forum Community', path: 'forum' },
    { icon: 'fas fa-ticket-alt', label: 'Tickets', path: 'tickets' }
  ];

  activePath = 'dashboard';
  activeSection = '';
  settings$: Observable<AppSetting | null>;

  constructor(
    private router: Router,
    private configService: ConfigService
  ) {
    this.settings$ = this.configService.settings$;

    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        const url = event.urlAfterRedirects;

        // Split path and query params
        const [path, query] = url.split('?');

        // Handle path segments
        const urlSegments = path.split('/');
        const first = urlSegments[2] || 'dashboard';
        const second = urlSegments[3];
        this.activePath = second ? `${first}/${second}` : first;

        // Handle query params
        const params = new URLSearchParams(query);
        this.activeSection = params.get('section') || '';

        // Auto-expand parent menu if a child is active
        this.menuItems.forEach(item => {
          if (item.children) {
            const childActive = item.children.some(c => this.isActive(c));
            const expandKey = item.key || item.path;
            if (childActive && expandKey) {
              this.expandedMenus[expandKey] = true;
            }
          }
        });
      });
  }

  isActive(item: MenuItem): boolean {
    if (item.path) {
      const pathMatch =
        this.activePath === item.path ||
        this.activePath.startsWith(item.path + '/');

      if (item.section) {
        return pathMatch && this.activeSection === item.section;
      }
      return pathMatch;
    }

    // If it has children, check if any child is active
    if (item.children) {
      return item.children.some(child => this.isActive(child));
    }

    return false;
  }

  isParentActive(item: MenuItem): boolean {
    if (!item.children) return this.isActive(item);
    return item.children.some(c => this.isActive(c));
  }

  toggleDropdown(key: string | undefined): void {
    if (this.collapsed) {
      this.emitToggle();
      return;
    }
    if (key) {
      this.expandedMenus[key] = !this.expandedMenus[key];
    }
  }

  isExpanded(key: string | undefined): boolean {
    return !!key && !!this.expandedMenus[key];
  }

  emitToggle(): void {
    this.toggle.emit();
  }

  getIconPath(path?: string): string {
    if (!path) return 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z';

    const base = path.split('?')[0];
    const iconMap: { [key: string]: string } = {
      'dashboard': 'M3 13l8-6v12l-8-6zM13 3l6 6-6 6M3 3l8 6-8 6M13 13l8 6-8 6',
      'fleet': 'M4 16c0 .88.39 1.67 1 2.22V20c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h8v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1.78c.61-.55 1-1.34 1-2.22V5.67c0-.88-.39-1.67-1-2.22V2c0-.55-.45-1-1-1h-1c-.55 0-1 .45-1 1v1H6V2c0-.55-.45-1-1-1h-1c-.55 0-1 .45-1 1v.67z',
      'billing': 'M20 4h-16C2.67 4 2 4.67 2 5.5V18c0 .83.67 1.5 2 1.5s2-.67 2-1.5V5.5C22 4.67 21.33 4 20 4zM4 8h16v8H4V8zm2 2h2v2H6v-2zm0 4h2v2H6v-2z',
      'maintenance': 'M2 16h20v-2H2v2zm2.5-3.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5-.67 1.5-1.5 1.5-1.5-.67-1.5-1.5zM3 9c0-.55.45-1 1-1h3.55a1 1 0 0 1 .8.4l.85.85a1 1 0 0 1-.4.8H4a1 1 0 0 1-1-1V9zm1 4c0 .55.45 1 1 1h12.8a1 1 0 0 0 .8-.4l.85-.85a1 1 0 0 0-.4-.8H13a1 1 0 0 1-1-1v-1.5c0-.28-.22-.5-.5-.5H7.5c-.28 0-.5.22-.5.5V9c0-.55.45-1 1-1h2c.55 0 1 .45 1 1v4z',
      'bookings': 'M15 2H9a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V3a1 1 0 0 0-1-1zM4 6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v5H4V6zm1 7a1 1 0 0 0-1 1v1a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-1a1 1 0 0 0-1-1H5zm8 0a1 1 0 0 0-1 1v1a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-1a1 1 0 0 0-1-1h-2z',
      'claims': 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z',
      'users': 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 7a4 4 1 0 0-8 4 4 0 0 0 0 8z M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
      'settings': 'M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.3-.06.61-.06.94s.02.64.06.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.5c-1.93 0-3.5-1.57-3.5-3.5s1.57-3.5 3.5-3.5 3.5 1.57 3.5 3.5-1.57 3.5-3.5 3.5z',
      'notifications': 'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z',
      'tickets': 'M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2z',
      'forum': 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'
    };
    return iconMap[base] || 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z';
  }
}