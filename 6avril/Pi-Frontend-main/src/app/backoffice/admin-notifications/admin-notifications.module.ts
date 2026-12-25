import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

import { AdminNotificationsComponent } from './admin-notifications.component';

const routes: Routes = [
  {
    path: '',
    component: AdminNotificationsComponent
  }
];

@NgModule({
  declarations: [AdminNotificationsComponent],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule.forChild(routes)
  ]
})
export class AdminNotificationsModule { }
