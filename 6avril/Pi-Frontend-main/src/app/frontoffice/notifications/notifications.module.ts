import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { NotificationsComponent } from './notifications.component';
import { NotificationBellComponent } from './notification-bell/notification-bell.component';

const routes: Routes = [
  {
    path: '',
    component: NotificationsComponent
  }
];

@NgModule({
  declarations: [
    NotificationsComponent,
    NotificationBellComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule.forChild(routes)
  ],
  exports: [NotificationBellComponent]
})
export class NotificationsModule { }
