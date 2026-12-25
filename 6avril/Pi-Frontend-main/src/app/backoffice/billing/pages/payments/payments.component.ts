import { Component, OnInit } from '@angular/core';
import { BillingService } from '../../billing.service';
import { PaymentResponse, PaymentStatus, TransactionResponse, TransactionType, TransactionStatus as TxStatus } from '../../../../frontoffice/payment/models/payment.model';

@Component({
  selector: 'app-admin-payments',
  templateUrl: './payments.component.html',
  styleUrls: ['./payments.component.css']
})
export class AdminPaymentsComponent implements OnInit {
  payments: PaymentResponse[] = [];
  loading = false;
  error: string | null = null;

  // Transactions modal state
  selectedPaymentId: string | null = null;
  transactions: TransactionResponse[] = [];
  transactionsLoading: boolean = false;
  showTransactionsModal: boolean = false;

  constructor(private billingService: BillingService) {}

  ngOnInit(): void {
    this.loadPayments();
  }

  loadPayments(): void {
    this.loading = true;
    this.error = null;

    this.billingService.getAllPayments().subscribe({
      next: (payments: PaymentResponse[]) => {
        this.payments = payments;
        this.loading = false;
      },
      error: (err: any) => {
        console.error('Failed to load payments:', err);
        this.error = err.message || 'Failed to load payments.';
        this.loading = false;
      }
    });
  }

  showDetails(paymentId: string): void {
    this.selectedPaymentId = paymentId;
    this.transactionsLoading = true;
    this.showTransactionsModal = true;

    this.billingService.getPaymentTransactions(paymentId).subscribe({
      next: (transactions: TransactionResponse[]) => {
        // Sort by timestamp descending (most recent first)
        this.transactions = [...transactions].sort((a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        this.transactionsLoading = false;
      },
      error: (err: any) => {
        console.error('Failed to load transactions:', err);
        this.transactions = [];
        this.transactionsLoading = false;
      }
    });
  }

  closeModal(): void {
    this.showTransactionsModal = false;
    this.selectedPaymentId = null;
    this.transactions = [];
  }

  getStatusBadgeClass(status: PaymentStatus | undefined): string {
    if (!status) return 'status-unknown';
    const statusLower = status.toLowerCase();
    return `status-badge status-${statusLower}`;
  }

  getTransactionStatusBadgeClass(status: TxStatus | undefined): string {
    if (!status) return 'status-unknown';
    const statusLower = status.toLowerCase();
    return `status-badge status-${statusLower}`;
  }

  getTransactionTypeLabel(type: TransactionType): string {
    return type === TransactionType.CHARGE ? 'Charge' : 'Refund';
  }

  formatDate(dateString: string | null | undefined): string {
    if (!dateString) return '-';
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
}
