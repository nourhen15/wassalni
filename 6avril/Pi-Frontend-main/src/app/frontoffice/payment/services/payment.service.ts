import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { Payment, PaymentResponse, PaymentMethod, PaymentStatus, PaymentProviderType, RefundResponse } from '../models/payment.model';

/**
 * Simple JWT decoder (does not verify signature)
 */
function decodeJwt(token: string): any {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    console.error('Failed to decode JWT:', e);
    return null;
  }
}

@Injectable({
  providedIn: 'root'
})
export class PaymentService {

  private readonly API_BASE = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  /**
   * Process a payment for a booking
   * POST /api/v1/payments/booking/{bookingId}/pay
   */
  processPayment(
    bookingId: string,
    amount: number,
    paymentMethod: PaymentMethod
  ): Observable<PaymentResponse> {
    const url = `${this.API_BASE}/api/v1/payments/booking/${bookingId}/pay`;

    // Build PaymentRequest body (matching backend PaymentRequest DTO)
    const body = {
      userId: this.getUserIdFromStorage(),
      userName: this.getUserNameFromStorage(),
      amount: amount,
      paymentMethod: {
        type: paymentMethod.type,
        lastFour: paymentMethod.lastFour,
        brand: paymentMethod.brand,
        expiryMonth: paymentMethod.expiryMonth,
        expiryYear: paymentMethod.expiryYear,
        country: paymentMethod.country || 'TN'
      }
    };

    return this.http.post<PaymentResponse>(url, body).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Get a specific payment by ID
   * GET /api/v1/payments/{id}
   */
  getPayment(paymentId: string): Observable<PaymentResponse> {
    const url = `${this.API_BASE}/api/v1/payments/${paymentId}`;
    return this.http.get<PaymentResponse>(url).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Get the latest payment for a booking
   * GET /api/v1/payments/booking/{bookingId}/status
   */
  getPaymentByBooking(bookingId: string): Observable<PaymentResponse | null> {
    const url = `${this.API_BASE}/api/v1/payments/booking/${bookingId}/status`;
    return this.http.get<PaymentResponse>(url).pipe(
      catchError(error => {
        // If 404, return null (no payment found)
        if (error.status === 404) {
          return of(null);
        }
        return throwError(() => error);
      })
    );
  }

  /**
   * Refund a completed payment
   * POST /api/v1/payments/booking/{bookingId}/refund
   */
  refundPayment(bookingId: string): Observable<PaymentResponse> {
    const url = `${this.API_BASE}/api/v1/payments/booking/${bookingId}/refund`;

    // Build RefundRequest body
    const body = {
      reason: 'Customer requested refund' // Default reason
    };

    return this.http.post<PaymentResponse>(url, body).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Get current user's payment history
   * GET /api/v1/payments/user/me
   * X-User-Id header is automatically added by AuthInterceptor
   */
  getMyPayments(): Observable<PaymentResponse[]> {
    const url = `${this.API_BASE}/api/v1/payments/user/me`;
    return this.http.get<PaymentResponse[]>(url).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Request a refund for a payment
   * POST /api/v1/payments/{paymentId}/refund
   * X-User-Id header is automatically added by AuthInterceptor
   */
  requestRefund(paymentId: string, reason: string): Observable<RefundResponse> {
    const url = `${this.API_BASE}/api/v1/payments/${paymentId}/refund`;
    const body = {
      requestedBy: this.getUserIdFromStorage(),
      reason
    };
    return this.http.post<RefundResponse>(url, body).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Download payment receipt as PDF
   * GET /api/v1/payments/{paymentId}/receipt
   */
  downloadReceipt(paymentId: string): Observable<Blob> {
    const url = `${this.API_BASE}/api/v1/payments/${paymentId}/receipt`;
    return this.http.get(url, { responseType: 'blob' }).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Helper: Check if a payment is refundable
   */
  isRefundable(payment: PaymentResponse): boolean {
    return payment.status === PaymentStatus.COMPLETED && !payment.providerPaymentId?.startsWith('refund_');
  }

  /**
   * Extract user ID from JWT token (sub claim) stored in localStorage
   */
  private getUserIdFromStorage(): string {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      throw new Error('No auth token found. Please log in.');
    }

    const payload = decodeJwt(token);
    if (!payload || !payload.sub) {
      throw new Error('Invalid JWT token: missing sub claim');
    }

    return payload.sub; // This is the user ID (UUID)
  }

  /**
   * Extract username from JWT token stored in localStorage
   */
  private getUserNameFromStorage(): string {
    const token = localStorage.getItem('auth_token');
    if (!token) return 'Guest';

    const payload = decodeJwt(token);
    if (!payload) return 'Guest';

    // Try common claims for username
    return payload.preferred_username || payload.name || payload.username || 'Guest';
  }

  /**
   * Common error handler
   */
  private handleError(error: any): Observable<never> {
    const errMsg = error.error?.message || error.message || 'Unknown error occurred';
    return throwError(() => new Error(errMsg));
  }
}
