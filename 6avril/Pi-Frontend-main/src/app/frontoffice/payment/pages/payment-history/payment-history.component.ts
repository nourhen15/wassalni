import { Component, OnInit } from '@angular/core';
import { PaymentService } from '../../services/payment.service';
import { PaymentResponse, PaymentStatus, RefundResponse, RefundStatus } from '../../models/payment.model';

@Component({
  selector: 'app-payment-history',
  standalone: false,
  templateUrl: './payment-history.component.html',
  styleUrls: ['./payment-history.component.css']
})
export class PaymentHistoryComponent implements OnInit {

  payments: PaymentResponse[] = [];
  loading = false;
  error: string | null = null;

  // Refund request state
  refundingPaymentId: string | null = null;
  processingRefundId: string | null = null;

  constructor(private paymentService: PaymentService) {}

  ngOnInit(): void {
    this.loadPayments();
  }

  loadPayments(): void {
    this.loading = true;
    this.error = null;

    this.paymentService.getMyPayments().subscribe({
      next: (payments) => {
        this.payments = payments;
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load payments:', err);
        this.error = err.message || 'Failed to load payment history. Please try again.';
        this.loading = false;
      }
    });
  }

  getStatusBadgeClass(status: PaymentStatus | undefined): string {
    if (!status) return 'status-unknown';
    const statusLower = status.toLowerCase();
    return `status-badge status-${statusLower}`;
  }

  getRefundStatusBadgeClass(status: string | undefined): string {
    if (!status) return 'status-unknown';
    const statusLower = status.toLowerCase();
    return `status-badge status-${statusLower}`;
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  formatCurrency(amount: number): string {
    return amount.toFixed(2) + ' TND';
  }

  getPaymentMethodLabel(payment: PaymentResponse): string {
    if (!payment.paymentMethod) return 'N/A';
    const method = payment.paymentMethod;
    return `${method.brand ? method.brand.toUpperCase() : 'CARD'} **** ${method.lastFour}`;
  }

  // ── Refund UI Logic ───────────────────────────────────────
  canRequestRefund(payment: PaymentResponse): boolean {
    return payment.status === PaymentStatus.COMPLETED && !payment.refund;
  }

  hasRefund(payment: PaymentResponse): boolean {
    return !!payment.refund;
  }

  getRefundStatus(payment: PaymentResponse): string {
    return payment.refund?.status || '';
  }

  isRefunding(paymentId: string): boolean {
    return this.refundingPaymentId === paymentId;
  }

  openRefundForm(paymentId: string): void {
    this.refundingPaymentId = paymentId;
  }

  cancelRefundForm(): void {
    this.refundingPaymentId = null;
  }

  submitRefund(paymentId: string, reason: string): void {
    const trimmedReason = reason?.trim();
    if (!trimmedReason) {
      alert('Please enter a reason for the refund.');
      return;
    }
    this.processingRefundId = paymentId;
    this.paymentService.requestRefund(paymentId, trimmedReason).subscribe({
      next: (refund: RefundResponse) => {
        // Reload payments to get updated refund status from backend
        this.loadPayments();
        this.refundingPaymentId = null;
        this.processingRefundId = null;
        alert('Refund request submitted successfully. You will be notified when it is processed.');
      },
      error: (err) => {
        console.error('Failed to request refund:', err);
        alert(err.message || 'Failed to submit refund request.');
        this.refundingPaymentId = null;
        this.processingRefundId = null;
      }
    });
  }

  downloadReceipt(paymentId: string): void {
    this.paymentService.downloadReceipt(paymentId).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `receipt-${paymentId}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      },
      error: (err) => {
        console.error('Failed to download receipt', err);
        alert('Failed to download receipt. Please try again later.');
      }
    });
  }
}
