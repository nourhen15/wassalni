import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { PaymentPageComponent } from './pages/payment/payment.component';
import { PaymentHistoryComponent } from './pages/payment-history/payment-history.component';

const routes: Routes = [
  {
    path: '',
    component: PaymentPageComponent
  },
  {
    path: 'history',
    component: PaymentHistoryComponent
  },
  {
    path: ':bookingId',
    component: PaymentPageComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class PaymentRoutingModule { }
