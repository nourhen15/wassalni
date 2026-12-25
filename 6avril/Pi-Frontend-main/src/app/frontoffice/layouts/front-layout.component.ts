import { Component } from '@angular/core';

@Component({
  selector: 'app-front-layout',
  template: `
    <app-header></app-header>
    <main class="main-content">
      <router-outlet></router-outlet>
    </main>
    <app-footer></app-footer>
  `,
  styles: [`
    .main-content {
      min-height: calc(100vh - 200px);
      display: flex;
      flex-direction: column;
      padding-top: 64px;
    }
  `]
})
export class FrontLayoutComponent { }
