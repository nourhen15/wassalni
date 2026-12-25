import { Component, OnInit } from '@angular/core';
import { BookingService, ScheduleInfo, RouteInfo, BookingAnalysis } from '../services/booking.service';
import { Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-my-bookings',
  templateUrl: './my-bookings.component.html',
  styleUrl: './my-bookings.component.css'
})
export class MyBookingsComponent implements OnInit {
  bookings: any[] = [];
  selectedBooking: any = null;
  showDetail = false;

  scheduleInfo: ScheduleInfo | null = null;
  routeInfo: RouteInfo | null = null;
  loadingDetail = false;

  // Email
  isSendingEmail = false;
  emailSuccess = '';
  emailError = '';

  // Cancel modal
  showCancelModal = false;
  cancelTarget: {
    type: 'booking' | 'tickets';
    bookingId: string;
    ticketIds?: string[];
    label: string;
  } | null = null;
  selectedTicketIds: Set<string> = new Set();
  isCancelling = false;
  cancelError = '';

  // ── AI Analysis ─────────────────────────────────────────────
  // The full analysis object returned by the backend (includes XGBoost ML score)
  analysis: BookingAnalysis | null = null;
  analysisLoading = false;

  // The Claude narrative is now returned directly from the backend
  // (BookingAnalysisService.java calls Claude — no API key in the browser)
  aiNarrative = '';
  aiNarrativeLoading = false;

  activeStatus = 'all';
  routeMap: Record<number, RouteInfo> = {};

  constructor(private bookingService: BookingService, private router: Router) {}

  ngOnInit() { this.loadBookings(); }

  loadBookings() {
    this.bookingService.getAllBookings().subscribe({
      next: (res) => {
        this.bookings = res;
        const uniqueRouteIds = [...new Set(res.map((b: any) => b.routeId).filter(Boolean))];
        uniqueRouteIds.forEach((routeId: number) => {
          this.bookingService.getRoute(routeId).subscribe({
            next: (route) => { this.routeMap[routeId] = route; },
            error: () => {}
          });
        });
      },
      error: (err) => console.error('Failed to load bookings', err)
    });
  }

  get filteredBookings(): any[] {
    if (this.activeStatus === 'all') return this.bookings;
    return this.bookings.filter(b => b.status === this.activeStatus);
  }

  setFilter(status: string) { this.activeStatus = status; }

  // ── VIEW DETAIL ─────────────────────────────────────────────
  viewDetail(id: string) {
    this.loadingDetail  = true;
    this.scheduleInfo   = null;
    this.routeInfo      = null;
    this.emailSuccess   = '';
    this.emailError     = '';
    this.analysis       = null;
    this.aiNarrative    = '';

    this.bookingService.getBooking(id).subscribe({
      next: (booking) => {
        this.selectedBooking   = booking;
        this.selectedTicketIds = new Set();
        this.showDetail        = true;

        if (booking.scheduleId && booking.routeId) {
          forkJoin({
            schedule: this.bookingService.getSchedule(booking.scheduleId).pipe(catchError(() => of(null))),
            route:    this.bookingService.getRoute(booking.routeId).pipe(catchError(() => of(null)))
          }).subscribe(({ schedule, route }) => {
            this.scheduleInfo  = schedule;
            this.routeInfo     = route;
            this.loadingDetail = false;
          });
        } else {
          this.loadingDetail = false;
        }

        // Trigger ML analysis for active bookings
        if (booking.status === 'CONFIRMED' || booking.status === 'PENDING') {
          this.loadAnalysis(id);
        }
      },
      error: (err) => { console.error(err); this.loadingDetail = false; }
    });
  }

  closeDetail() {
    this.showDetail        = false;
    this.selectedBooking   = null;
    this.scheduleInfo      = null;
    this.routeInfo         = null;
    this.selectedTicketIds = new Set();
    this.emailSuccess      = '';
    this.emailError        = '';
    this.analysis          = null;
    this.aiNarrative       = '';
  }

  confirmBooking(id: string) {
    this.router.navigate(['/payment', id]);
  }

  // ── SEND TICKETS BY EMAIL ───────────────────────────────────
  sendTicketsByEmail() {
    if (!this.selectedBooking) return;
    this.isSendingEmail = true;
    this.emailSuccess   = '';
    this.emailError     = '';

    this.bookingService.sendTicketsByEmail(this.selectedBooking.id).subscribe({
      next: (res) => {
        this.isSendingEmail = false;
        this.emailSuccess   = res.message || 'Tickets sent to your email!';
      },
      error: (err) => {
        this.isSendingEmail = false;
        this.emailError = err.message || 'Failed to send email. Please try again.';
      }
    });
  }

  // ── ML + AI ANALYSIS ────────────────────────────────────────
  /**
   * Calls POST /api/v1/bookings/{id}/analyze on the Spring Boot backend.
   *
   * The backend:
   *  1. Fetches booking history + fleet data
   *  2. Sends features to the Python/XGBoost ML service → real ML score
   *  3. Optionally calls Claude API to generate aiNarrative (server-side)
   *  4. Returns the full BookingAnalysis object
   *
   * We never call Claude or the ML service directly from the browser.
   */
  loadAnalysis(bookingId: string) {
    this.analysisLoading    = true;
    this.aiNarrativeLoading = true;
    this.analysis           = null;
    this.aiNarrative        = '';

    this.bookingService.analyzeBooking(bookingId).subscribe({
      next: (analysis) => {
        this.analysis           = analysis;
        this.analysisLoading    = false;

        // The Claude narrative is already in the response (generated server-side)
        if ((analysis as any).aiNarrative) {
          this.aiNarrative        = (analysis as any).aiNarrative;
          this.aiNarrativeLoading = false;
        } else {
          // No Claude key configured on the server — show nothing
          this.aiNarrativeLoading = false;
        }
      },
      error: (err) => {
        console.warn('ML Analysis unavailable:', err);
        this.analysisLoading    = false;
        this.aiNarrativeLoading = false;
      }
    });
  }

  // ── ML Score display helpers ─────────────────────────────────
  /**
   * Returns the XGBoost probability as a percentage string, e.g. "73%"
   */
  getMlScorePercent(): string {
    if (!this.analysis) return '—';
    return Math.round(this.analysis.noShowScore * 100) + '%';
  }

  /**
   * Returns a model confidence label extracted from noShowReasons
   * (the backend appends "Score XGBoost : X% (confiance modèle : Y)")
   */
  getMlConfidence(): string {
    if (!this.analysis?.noShowReasons) return '';
    const line = this.analysis.noShowReasons.find(r => r.toLowerCase().includes('xgboost'));
    if (!line) return '';
    const match = line.match(/confiance[^:]*:\s*(\w+)/i);
    return match ? match[1] : '';
  }

  getRiskColor(risk: string): string {
    const colors: Record<string, string> = {
      LOW: '#10b981', MEDIUM: '#f59e0b', HIGH: '#ef4444'
    };
    return colors[risk] || '#6b7280';
  }

  getRiskLabel(risk: string): string {
    const labels: Record<string, string> = {
      LOW: 'Low Risk', MEDIUM: 'Medium Risk', HIGH: 'High Risk'
    };
    return labels[risk] || risk;
  }

  // ── CANCEL WHOLE BOOKING ────────────────────────────────────
  promptCancelBooking(id: string) {
    this.cancelTarget = {
      type: 'booking',
      bookingId: id,
      label: 'Cancel entire booking and all tickets'
    };
    this.showCancelModal = true;
    this.cancelError = '';
  }

  // ── CANCEL SELECTED TICKETS ─────────────────────────────────
  toggleTicketSelect(ticketId: string) {
    if (this.selectedTicketIds.has(ticketId)) {
      this.selectedTicketIds.delete(ticketId);
    } else {
      this.selectedTicketIds.add(ticketId);
    }
    this.selectedTicketIds = new Set(this.selectedTicketIds);
  }

  isTicketSelected(ticketId: string): boolean {
    return this.selectedTicketIds.has(ticketId);
  }

  promptCancelTickets() {
    if (this.selectedTicketIds.size === 0) return;
    const ids = Array.from(this.selectedTicketIds);
    this.cancelTarget = {
      type: 'tickets',
      bookingId: this.selectedBooking.id,
      ticketIds: ids,
      label: `Cancel ${ids.length} selected ticket${ids.length > 1 ? 's' : ''}`
    };
    this.showCancelModal = true;
    this.cancelError = '';
  }

  closeCancelModal() {
    this.showCancelModal = false;
    this.cancelTarget    = null;
    this.cancelError     = '';
  }

  executeCancel() {
    if (!this.cancelTarget) return;
    this.isCancelling = true;
    this.cancelError  = '';

    if (this.cancelTarget.type === 'booking') {
      this.bookingService.cancelBooking(this.cancelTarget.bookingId).subscribe({
        next: () => {
          this.isCancelling = false;
          this.closeCancelModal();
          this.closeDetail();
          this.loadBookings();
        },
        error: (err) => {
          this.isCancelling = false;
          this.cancelError = err.message || 'Cancellation failed.';
        }
      });

    } else if (this.cancelTarget.type === 'tickets' && this.cancelTarget.ticketIds) {
      const bookingId = this.cancelTarget.bookingId;
      this.bookingService.cancelTickets(bookingId, this.cancelTarget.ticketIds).subscribe({
        next: () => {
          this.isCancelling = false;
          this.closeCancelModal();
          this.closeDetail();
          this.loadBookings();
        },
        error: (err) => {
          this.isCancelling = false;
          this.cancelError = err.message || 'Ticket cancellation failed.';
        }
      });
    }
  }

  // ── DELETE ──────────────────────────────────────────────────
  deleteBooking(id: string) {
    if (!confirm('Permanently delete this booking?')) return;
    this.bookingService.deleteBooking(id).subscribe({
      next: () => { this.closeDetail(); this.loadBookings(); },
      error: (err) => console.error(err)
    });
  }

  // ── UTILS ───────────────────────────────────────────────────
  canCancelBooking(status: string): boolean {
    return status === 'PENDING' || status === 'CONFIRMED';
  }

  canCancelTickets(booking: any): boolean {
    if (booking.status !== 'CONFIRMED') return false;
    if (!booking.tickets?.some((t: any) => t.status !== 'CANCELLED')) return false;

    // Use ML smart deadline from analysis if available
    if (this.analysis?.deadlineExpiresAt) {
      return new Date() < new Date(this.analysis.deadlineExpiresAt);
    }

    // Fallback: static 24h rule
    if (this.scheduleInfo?.departureTime) {
      const departure = new Date(this.scheduleInfo.departureTime);
      const deadline  = new Date(departure.getTime() - 24 * 60 * 60 * 1000);
      if (new Date() > deadline) return false;
    }

    return true;
  }

  get activeTickets(): any[] {
    if (!this.selectedBooking) return [];
    return (this.selectedBooking.tickets || []).filter((t: any) => t.status !== 'CANCELLED');
  }

  get cancelledTickets(): any[] {
    if (!this.selectedBooking) return [];
    return (this.selectedBooking.tickets || []).filter((t: any) => t.status === 'CANCELLED');
  }

  getActiveCount(booking: any): number {
    if (!booking?.tickets) return 0;
    return booking.tickets.filter((t: any) => t.status !== 'CANCELLED').length;
  }

  getStatusCounts(): Record<string, number> {
    const counts: Record<string, number> = { all: this.bookings.length };
    for (const b of this.bookings) {
      counts[b.status] = (counts[b.status] || 0) + 1;
    }
    return counts;
  }

  getStatusIcon(status: string): string {
    const icons: Record<string, string> = {
      CONFIRMED: '✓', PENDING: '○', CANCELLED: '✕', PAYMENT_FAILED: '!'
    };
    return icons[status] || '?';
  }
}