import { Component, OnInit } from '@angular/core';
import { BillingService, AdminRefundResponse } from '../../billing.service';

@Component({
  selector: 'app-admin-refunds',
  templateUrl: './refunds.component.html',
  styleUrls: ['./refunds.component.css']
})
export class AdminRefundsComponent implements OnInit {
  refunds: AdminRefundResponse[] = [];
  loading = false;
  error: string | null = null;
  processingRefundId: string | null = null;

  constructor(private billingService: BillingService) {}

  ngOnInit(): void {
    this.loadRefunds();
  }

  loadRefunds(): void {
    this.loading = true;
    this.error = null;

    this.billingService.getAllRefunds().subscribe({
      next: (refunds: AdminRefundResponse[]) => {
        this.refunds = refunds;
        this.loading = false;
      },
      error: (err: any) => {
        console.error('Failed to load refunds:', err);
        this.error = err.message || 'Failed to load refunds.';
        this.loading = false;
      }
    });
  }

  canApproveOrReject(status: string): boolean {
    const normalized = status?.trim().toUpperCase();
    console.log('Checking status:', status, '-> normalized:', normalized);
    return normalized === 'REQUESTED';
  }

  approveRefund(refund: AdminRefundResponse): void {
    if (!confirm('Are you sure you want to approve this refund?')) {
      return;
    }
    this.processRefund(refund.refundId, 'approve');
  }

  rejectRefund(refund: AdminRefundResponse): void {
    if (!confirm('Are you sure you want to reject this refund?')) {
      return;
    }
    this.processRefund(refund.refundId, 'reject');
  }

  private processRefund(refundId: string, action: 'approve' | 'reject'): void {
    this.processingRefundId = refundId;
    const request$ = action === 'approve'
      ? this.billingService.approveRefund(refundId)
      : this.billingService.rejectRefund(refundId);

    request$.subscribe({
      next: () => {
        // Reload list after successful action
        this.processingRefundId = null;
        this.loadRefunds();
      },
      error: (err: any) => {
        console.error(`Failed to ${action} refund:`, err);
        alert(`Error: ${err.message || 'Failed to process refund'}`);
        this.processingRefundId = null;
      }
    });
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

  getStatusBadgeClass(status: string): string {
    if (!status) return 'status-unknown';
    const statusLower = status.toLowerCase();
    return `status-badge status-${statusLower}`;
  }
}
