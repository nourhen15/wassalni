import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { BookingRoutingModule } from './booking-routing.module';
import { SharedModule } from '../../shared/shared.module';
import { MyBookingsComponent } from './my-bookings/my-bookings.component';

@NgModule({
  declarations: [
    MyBookingsComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    BookingRoutingModule,
    SharedModule
  ]
})
export class BookingModule { }
