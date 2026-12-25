import { Component, HostListener } from '@angular/core';

@Component({
  selector: 'app-back-layout',
  template: `
    <app-sidebar [collapsed]="isSidebarCollapsed" (toggle)="onToggleSidebar()"></app-sidebar>
    <div class="main-wrapper" [class.expanded]="isSidebarCollapsed">
      <app-admin-navbar (toggleSidebar)="onToggleSidebar()"></app-admin-navbar>
      <main class="content">
        <div class="container-fluid">
          <router-outlet></router-outlet>
        </div>
      </main>
    </div>
  `,
  styleUrls: ['./back-layout.component.css']
})
export class BackLayoutComponent {
  isSidebarCollapsed = false;
  sidebarCollapsedKey = 'sidebarCollapsed';

  constructor() {
    const saved = localStorage.getItem(this.sidebarCollapsedKey);
    if (saved !== null) {
      this.isSidebarCollapsed = saved === 'true';
    }
  }

  onToggleSidebar() {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
    localStorage.setItem(this.sidebarCollapsedKey, this.isSidebarCollapsed.toString());
  }

  @HostListener('window:resize')
  onResize() {
    // Could adjust sidebar behavior based on screen size
  }
}
