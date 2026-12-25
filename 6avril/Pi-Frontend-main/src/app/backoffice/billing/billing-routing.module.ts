import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AdminPaymentsComponent } from './pages/payments/payments.component';
import { AdminRefundsComponent } from './pages/refunds/refunds.component';
import { PaymentStatsComponent } from './pages/stats/stats.component';

const routes: Routes = [
  {
    path: '',
    redirectTo: 'payments',
    pathMatch: 'full'
  },
  {
    path: 'payments',
    component: AdminPaymentsComponent
  },
  {
    path: 'refunds',
    component: AdminRefundsComponent
  },
  {
    path: 'stats',
    component: PaymentStatsComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BillingRoutingModule { }
