import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { CurrencyPipe } from '@angular/common';

import { PaymentRoutingModule } from './payment-routing.module';
import { SharedModule } from '../../shared/shared.module';

// Components
import { PaymentPageComponent } from './pages/payment/payment.component';
import { PaymentFormComponent } from './components/payment-form/payment-form.component';
import { PaymentStatusComponent } from './components/payment-status/payment-status.component';
import { PaymentSummaryComponent } from './components/payment-summary/payment-summary.component';
import { PaymentLoadingSpinnerComponent } from './components/loading-spinner/loading-spinner.component';
import { PaymentHistoryComponent } from './pages/payment-history/payment-history.component';

@NgModule({
  declarations: [
    PaymentPageComponent,
    PaymentFormComponent,
    PaymentStatusComponent,
    PaymentSummaryComponent,
    PaymentLoadingSpinnerComponent,
    PaymentHistoryComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    PaymentRoutingModule,
    SharedModule
  ],
  providers: [CurrencyPipe]
})
export class PaymentModule { }
