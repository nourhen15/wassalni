import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { BackofficeRoutingModule } from './backoffice-routing.module';
import { BackLayoutComponent } from './layouts/back-layout.component';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { AdminNavbarComponent } from './components/admin-navbar/admin-navbar.component';
import { ProfileModule } from '../frontoffice/auth/profile/profile.module';
import { SettingsComponent } from './settings/settings.component';
import { SharedModule } from '../shared/shared.module';

@NgModule({
  declarations: [
    BackLayoutComponent,
    SidebarComponent,
    AdminNavbarComponent,
    SettingsComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    BackofficeRoutingModule,
    ProfileModule,
    SharedModule
  ]
})
export class BackofficeModule { }
