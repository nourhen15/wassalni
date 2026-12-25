import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';

import { FrontLayoutComponent } from './layouts/front-layout.component';
import { AuthGuard } from '../guards/auth.guard';

const routes: Routes = [
  {
    path: '',
    component: FrontLayoutComponent,
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      // Auth routes (public)
      { path: 'home', loadChildren: () => import('./home/home.module').then(m => m.HomeModule) },
      { path: 'fleet', loadChildren: () => import('./fleet/fleet.module').then(m =>  m.FleetModule), },

      // Auth routes (public)
      { path: 'login', loadChildren: () => import('./auth/login/login.module').then(m => m.LoginModule) },
      { path: 'register', loadChildren: () => import('./auth/register/register.module').then(m => m.RegisterModule) },
      { path: 'forgot-password', loadChildren: () => import('./auth/forgot-password/forgot-password.module').then(m => m.ForgotPasswordModule) },
      // Protected routes - require authentication
      { path: 'payment', loadChildren: () => import('./payment/payment.module').then(m => m.PaymentModule), canActivate: [AuthGuard] },
      { path: 'payment/:bookingId', loadChildren: () => import('./payment/payment.module').then(m => m.PaymentModule), canActivate: [AuthGuard] },
      { path: 'notifications', loadChildren: () => import('./notifications/notifications.module').then(m => m.NotificationsModule), canActivate: [AuthGuard] },
      { path: 'login', loadChildren: () => import('./auth/login/login.module').then(m => m.LoginModule) },
      { path: 'register', loadChildren: () => import('./auth/register/register.module').then(m => m.RegisterModule) },
      { path: 'booking', loadChildren: () => import('./booking/booking.module').then(m => m.BookingModule), canActivate: [AuthGuard] },
      { path: 'forum', loadChildren: () => import('./forum/forum.module').then(m => m.ForumModule) },
      { path: 'profile', loadChildren: () => import('./auth/profile/profile.module').then(m => m.ProfileModule), canActivate: [AuthGuard] },
      { path: 'complaints', loadChildren: () => import('./complaints/complaints.module').then(m => m.ComplaintsModule), canActivate: [AuthGuard] },
      { path: 'diagnostic', loadChildren: () => import('./diagnostic/diagnostic.module').then(m => m.DiagnosticModule) }

    ]
  }
];

@NgModule({
  imports: [CommonModule, RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FrontofficeRoutingModule { }
