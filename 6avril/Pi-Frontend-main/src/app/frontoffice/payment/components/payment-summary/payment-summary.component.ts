import { Component, Input } from '@angular/core';
import { CommonModule} from '@angular/common';
import { Booking } from '../../models/booking.model';

@Component({
  selector: 'app-payment-summary',
  standalone: false,
  templateUrl: './payment-summary.component.html',
  styleUrls: ['./payment-summary.component.css']
})
export class PaymentSummaryComponent {
  @Input() booking!: Partial<Booking>;
  @Input() taxRate: number = 0.19; // 19% VAT in Tunisia

  get total(): number {
    const subtotal = this.booking?.totalPrice || 0;
    const tax = subtotal * this.taxRate;
    return subtotal + tax;
  }

  get tax(): number {
    return (this.booking?.totalPrice || 0) * this.taxRate;
  }
}
