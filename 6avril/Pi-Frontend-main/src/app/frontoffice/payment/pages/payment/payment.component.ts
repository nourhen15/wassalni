import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Observable, of, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { PaymentFormComponent } from '../../components/payment-form/payment-form.component';
import { PaymentStatusComponent } from '../../components/payment-status/payment-status.component';
import { PaymentSummaryComponent } from '../../components/payment-summary/payment-summary.component';
import { PaymentLoadingSpinnerComponent } from '../../components/loading-spinner/loading-spinner.component';

import { BookingService } from '../../../booking/services/booking.service';
import { FleetService } from '../../../fleet/services/fleet.service';
import { Booking, BookingStatus, TicketStatus } from '../../../payment/models/booking.model';
import { PaymentMethod } from '../../../payment/models/payment.model';
import { Schedule } from '../../../fleet/models/schedule.model';

// Enum for page states
enum PaymentState {
  LOADING_BOOKING = 'LOADING_BOOKING',
  PAYMENT_FORM = 'PAYMENT_FORM',
  PROCESSING = 'PROCESSING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  REFUNDING = 'REFUNDING',
  REFUND_SUCCESS = 'REFUND_SUCCESS',
  REFUND_FAILED = 'REFUND_FAILED'
}

@Component({
  selector: 'app-payment-page',
  standalone: false,
  templateUrl: './payment.component.html',
  styleUrls: ['./payment.component.css']
})
export class PaymentPageComponent implements OnInit {
  PaymentState = PaymentState;

  state: PaymentState = PaymentState.LOADING_BOOKING;
  booking!: Booking;
  errorMessage: string = '';
  totalAmount: number = 0;

  private bookingId!: string;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private bookingService: BookingService,
    private fleetService: FleetService
  ) {}

  ngOnInit(): void {
    this.bookingId = this.route.snapshot.paramMap.get('bookingId') || '';

    if (!this.isValidUUID(this.bookingId)) {
      console.error('Invalid booking ID:', this.bookingId);
      this.router.navigate(['/booking'], { queryParams: { error: 'invalid_booking' } });
      return;
    }

    this.loadBookingData();
  }

  private loadBookingData(): void {
    this.state = PaymentState.LOADING_BOOKING;

    this.bookingService.getBooking(this.bookingId).subscribe({
      next: (booking: Booking) => {
        this.booking = booking;
        this.totalAmount = booking.totalPrice;

        // Enrich booking with Fleet schedule data if scheduleId exists
        if (booking.scheduleId) {
          this.fleetService.getScheduleById(booking.scheduleId).subscribe({
            next: (schedule: Schedule) => {
              // Add display fields to booking object
              this.booking = {
                ...booking,
                company: schedule.bus?.plateNumber || 'N/A',
                busType: `Bus (${schedule.bus?.capacity} seats)`,
                departure: schedule.route?.departureCity,
                arrival: schedule.route?.arrivalCity
              };
              this.setStateBasedOnStatus(booking.status);
            },
            error: (err) => {
              console.error('Failed to load schedule:', err);
              // Proceed without enriched data
              this.setStateBasedOnStatus(booking.status);
            }
          });
        } else {
          this.setStateBasedOnStatus(booking.status);
        }
      },
      error: (err: any) => {
        console.error('Failed to load booking:', err);
        this.errorMessage = 'Booking not found or you do not have permission to view it.';
        this.state = PaymentState.FAILED;
      }
    });
  }

  private setStateBasedOnStatus(status: BookingStatus): void {
    if (status === BookingStatus.PENDING) {
      this.state = PaymentState.PAYMENT_FORM;
    } else if (status === BookingStatus.CONFIRMED) {
      this.state = PaymentState.SUCCESS;
    } else {
      this.state = PaymentState.FAILED;
      this.errorMessage = `Booking status is ${status}. Payment cannot be processed.`;
    }
  }

  handlePaymentSubmit(paymentMethod: PaymentMethod): void {
    this.state = PaymentState.PROCESSING;
    this.errorMessage = '';

    this.bookingService.confirmBooking(this.bookingId, paymentMethod).subscribe({
      next: (updatedBooking: Booking) => {
        this.booking = updatedBooking;
        if (updatedBooking.status === BookingStatus.CONFIRMED) {
          this.state = PaymentState.SUCCESS;
        } else {
          this.state = PaymentState.FAILED;
          this.errorMessage = `Payment failed. Booking status: ${updatedBooking.status}`;
        }
      },
      error: (err: any) => {
        console.error('Payment failed:', err);
        this.errorMessage = err.message || 'Payment processing failed. Please try again or use a different payment method.';
        this.state = PaymentState.FAILED;
      }
    });
  }

  retryPayment(): void {
    this.state = PaymentState.PAYMENT_FORM;
    this.errorMessage = '';
  }

  viewMyBookings(): void {
    // TODO: Navigate to my bookings page - check if route exists
    this.router.navigate(['/booking']);
  }

  viewPaymentHistory(): void {
    this.router.navigate(['/payment/history']);
  }

  private isValidUUID(str: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(str);
  }
}
