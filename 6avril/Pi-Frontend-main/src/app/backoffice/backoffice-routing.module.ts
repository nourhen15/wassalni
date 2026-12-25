import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { BackLayoutComponent } from './layouts/back-layout.component';
import { AuthGuard } from '../guards/auth.guard';
import { AdminGuard } from '../guards/admin.guard';
import { ProfileComponent } from '../frontoffice/auth/profile/profile.component';
import { SettingsComponent } from './settings/settings.component';

const routes: Routes = [
  {
    path: '',
    component: BackLayoutComponent,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },



      { path: 'billing', loadChildren: () => import('./billing/billing.module').then(m => m.BillingModule) },
      { path: 'notifications', loadChildren: () => import('./admin-notifications/admin-notifications.module').then(m => m.AdminNotificationsModule) },
      { path: 'dashboard', loadChildren: () => import('./dashboard/dashboard.module').then(m => m.DashboardModule) },
      { path: 'fleet', loadChildren: () => import('./fleet/fleet.module').then(m => m.FleetModule) },
      { path: 'forum', loadChildren: () => import('./forum/forum.module').then(m => m.ForumModule) },
      { path: 'bookings', loadChildren: () => import('./bookings/bookings.module').then(m => m.BookingsModule) },
      { path: 'claims', loadChildren: () => import('./claims/claims.module').then(m => m.ClaimsModule) },
      { path: 'profile', component: ProfileComponent },
      { path: 'users', loadChildren: () => import('./users/users.module').then(m => m.UsersModule) },
      { path: 'settings', component: SettingsComponent },
      { path: 'tickets', loadChildren: () => import('./tickets/tickets.module').then(m => m.TicketsModule) },
            { path: 'maintenance',loadChildren: () => import('./maintenance/maintenance.module').then(m => m.MaintenanceModule)}


    ]

  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BackofficeRoutingModule { }
