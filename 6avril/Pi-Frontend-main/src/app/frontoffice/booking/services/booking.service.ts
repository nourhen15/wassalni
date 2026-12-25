import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { Booking as BookingResponse } from '../../payment/models/booking.model';
import { PaymentMethod } from '../../payment/models/payment.model';

export interface CreateBookingRequest {
  scheduleId: number;
  tickets: Array<{ seatNumber: string }>;
}

export interface ScheduleInfo {
  id: number;
  departureTime: string;
  arrivalTime: string;
  availableSeats: number;
  price: number;
  busId: number;
  routeId: number;
}

export interface RouteInfo {
  id: number;
  departureCity: string;
  arrivalCity: string;
}

export interface BookingAnalysis {
  noShowRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  noShowScore: number;
  noShowReasons: string[];
  recommendedDeadlineHours: number;
  deadlineExpiresAt: string;
  deadlineReasons: string[];
  userTotalBookings: number;
  userCancelledBookings: number;
  busOccupancyPercent: number;
  hoursUntilDeparture: number;
  ticketPrice: number;
}

@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly API_BASE = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  createBooking(booking: CreateBookingRequest): Observable<BookingResponse> {
    return this.http.post<BookingResponse>(`${this.API_BASE}/api/v1/bookings`, booking)
      .pipe(catchError(this.handleError));
  }

  getBooking(id: string): Observable<BookingResponse> {
    return this.http.get<BookingResponse>(`${this.API_BASE}/api/v1/bookings/${id}`)
      .pipe(catchError(this.handleError));
  }

  confirmBooking(bookingId: string, paymentMethod: PaymentMethod): Observable<BookingResponse> {
    const body = {
      type:        paymentMethod.type,
      lastFour:    paymentMethod.lastFour,
      brand:       paymentMethod.brand,
      expiryMonth: paymentMethod.expiryMonth,
      expiryYear:  paymentMethod.expiryYear,
      country:     paymentMethod.country || 'TN',
      userName:    this.getUserNameFromStorage()
    };
    return this.http.put<BookingResponse>(`${this.API_BASE}/api/v1/bookings/${bookingId}/confirm`, body)
      .pipe(catchError(this.handleError));
  }

  cancelBooking(bookingId: string): Observable<BookingResponse> {
    return this.http.put<BookingResponse>(`${this.API_BASE}/api/v1/bookings/${bookingId}/cancel`, {})
      .pipe(catchError(this.handleError));
  }

  getAllBookings(): Observable<BookingResponse[]> {
    return this.http.get<BookingResponse[]>(`${this.API_BASE}/api/v1/bookings`)
      .pipe(catchError(this.handleError));
  }

  deleteBooking(id: string): Observable<void> {
    return this.http.delete<void>(`${this.API_BASE}/api/v1/bookings/${id}`)
      .pipe(catchError(this.handleError));
  }

  cancelTickets(bookingId: string, ticketIds: string[]): Observable<any> {
    return this.http.put<any>(`${this.API_BASE}/api/v1/bookings/${bookingId}/tickets/cancel`, { ticketIds })
      .pipe(catchError(this.handleError));
  }

  sendTicketsByEmail(bookingId: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.API_BASE}/api/v1/bookings/${bookingId}/send-tickets`, {}
    ).pipe(catchError(this.handleError));
  }

  analyzeBooking(bookingId: string): Observable<BookingAnalysis> {
    return this.http.post<BookingAnalysis>(
      `${this.API_BASE}/api/v1/bookings/${bookingId}/analyze`, {}
    ).pipe(catchError(this.handleError));
  }

  getSchedule(scheduleId: number): Observable<ScheduleInfo> {
    return this.http.get<ScheduleInfo>(`${this.API_BASE}/api/v1/fleet/schedules/${scheduleId}`)
      .pipe(catchError(this.handleError));
  }

  getRoute(routeId: number): Observable<RouteInfo> {
    return this.http.get<RouteInfo>(`${this.API_BASE}/api/v1/fleet/routes/${routeId}`)
      .pipe(catchError(this.handleError));
  }

  getTicketById(id: string): Observable<any> {
    return this.http.get<any>(`${this.API_BASE}/api/v1/tickets/${id}`)
      .pipe(catchError(this.handleError));
  }

  deleteTicket(id: string): Observable<void> {
    return this.http.delete<void>(`${this.API_BASE}/api/v1/tickets/${id}`)
      .pipe(catchError(this.handleError));
  }

  private handleError(error: any): Observable<never> {
    console.error('API Error:', error);
    let errMsg = error.error?.message || error.message || 'Unknown error occurred';
    if (error.error && typeof error.error === 'object') {
      try { errMsg += '\n' + JSON.stringify(error.error); } catch (_) {}
    }
    return throwError(() => new Error(errMsg));
  }

  private getUserNameFromStorage(): string {
    const token = localStorage.getItem('auth_token');
    if (!token) return 'Guest';
    try {
      const base64Url = token.split('.')[1];
      const base64    = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
      );
      const payload = JSON.parse(jsonPayload);
      return payload.preferred_username || payload.name || payload.username || 'Guest';
    } catch (e) {
      console.error('Failed to decode JWT in BookingService:', e);
      return 'Guest';
    }
  }
}