import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';

import { BookingsComponent } from './bookings.component';
import { FilterPipe } from './filter.pipe';
import { BookingsRoutingModule } from './bookings-routing.module';

@NgModule({
  declarations: [
    BookingsComponent,
    FilterPipe
  ],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    HttpClientModule,
    BookingsRoutingModule
  ]
})
export class BookingsModule { }
