import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PaymentResponse, TransactionResponse } from '../../frontoffice/payment/models/payment.model';

export interface AdminRefundResponse {
  refundId: string;
  paymentId: string;
  bookingId: string;
  userId: string;
  userName: string;
  amount: number;
  status: string;
  reason: string;
  requestedBy: string;
  createdAt: string;
  refundedAt: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class BillingService {

  private readonly API_BASE = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  // Admin: Get all payments
  getAllPayments(): Observable<PaymentResponse[]> {
    return this.http.get<PaymentResponse[]>(`${this.API_BASE}/api/v1/payments`);
  }

  // Admin: Get all refunds with payment details
  getAllRefunds(): Observable<AdminRefundResponse[]> {
    return this.http.get<AdminRefundResponse[]>(`${this.API_BASE}/api/v1/admin/refunds`);
  }

  // Admin: Approve a refund
  approveRefund(refundId: string): Observable<any> {
    return this.http.put(`${this.API_BASE}/api/v1/refunds/${refundId}/approve`, {});
  }

  // Admin: Reject a refund
  rejectRefund(refundId: string): Observable<any> {
    return this.http.put(`${this.API_BASE}/api/v1/refunds/${refundId}/reject`, {});
  }

  // Admin: Get transactions for a payment
  getPaymentTransactions(paymentId: string): Observable<TransactionResponse[]> {
    return this.http.get<TransactionResponse[]>(`${this.API_BASE}/api/v1/payments/${paymentId}/transactions`);
  }

  // Admin: Get payment stats for analytics dashboard
  getPaymentStats(): Observable<any> {
    return this.http.get<any>(`${this.API_BASE}/api/v1/payments/admin/stats`);
  }

  // Admin: Download payment receipt as PDF
  downloadReceipt(paymentId: string): Observable<Blob> {
    const url = `${this.API_BASE}/api/v1/payments/${paymentId}/receipt`;
    return this.http.get(url, { responseType: 'blob' });
  }
}
