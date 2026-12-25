import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { BillingRoutingModule } from './billing-routing.module';
import { AdminPaymentsComponent } from './pages/payments/payments.component';
import { AdminRefundsComponent } from './pages/refunds/refunds.component';
import { PaymentStatsComponent } from './pages/stats/stats.component';

@NgModule({
  declarations: [
    AdminPaymentsComponent,
    AdminRefundsComponent,
    PaymentStatsComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    BillingRoutingModule
  ]
})
export class BillingModule { }
