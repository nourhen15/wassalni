import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PaymentStatus, Payment } from '../../models/payment.model';

@Component({
  selector: 'app-payment-status',
  standalone: false,
  templateUrl: './payment-status.component.html',
  styleUrls: ['./payment-status.component.css']
})
export class PaymentStatusComponent {
  @Input() status!: PaymentStatus;

  getIcon(): string {
    switch (this.status) {
      case PaymentStatus.COMPLETED:
        return '✓';
      case PaymentStatus.FAILED:
      case PaymentStatus.SERVICE_UNAVAILABLE:
        return '✗';
      case PaymentStatus.REFUNDED:
        return '↩';
      case PaymentStatus.PROCESSING:
      case PaymentStatus.INITIATED:
        return '⏳';
      default:
        return '?';
    }
  }

  getLabel(): string {
    switch (this.status) {
      case PaymentStatus.COMPLETED:
        return 'Paid';
      case PaymentStatus.FAILED:
        return 'Failed';
      case PaymentStatus.REFUNDED:
        return 'Refunded';
      case PaymentStatus.PROCESSING:
        return 'Processing';
      case PaymentStatus.INITIATED:
        return 'Initiated';
      case PaymentStatus.SERVICE_UNAVAILABLE:
        return 'Service Unavailable';
      default:
        return this.status;
    }
  }
}
