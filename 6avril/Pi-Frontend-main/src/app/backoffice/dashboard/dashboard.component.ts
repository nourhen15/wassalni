import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { SecurityService, SecurityAlert } from '../../shared/services/security.service';

// ── Insights DTO ──────────────────────────────────────────────
export interface DailyStats {
  date: string;
  bookings: number;
  cancellations: number;
  revenue: number;
}

export interface ScheduleStat {
  scheduleId: number;
  totalBookings: number;
  confirmedBookings: number;
  revenue: number;
}

export interface AiAlert {
  type: string;
  severity: 'INFO' | 'WARNING' | 'DANGER';
  message: string;
  detail: string;
}

export interface InsightsResponse {
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  pendingBookings: number;
  paymentFailedBookings: number;
  totalRevenue: number;
  cancellationRate: number;
  totalTickets: number;
  cancelledTickets: number;
  last7Days: DailyStats[];
  topSchedules: ScheduleStat[];
  alerts: AiAlert[];
}

export interface KpiCard {
  title: string;
  value: string | number;
  change: number;
  color: string;
  icon: string;
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {

  insights: InsightsResponse | null = null;
  insightsLoading = true;
  insightsError = '';
  lastRefreshed: Date | null = null;

  private insightsUrl = 'http://localhost:9090/api/v1/admin/insights';

  quickActions = [
    { label: 'Manage Fleet',    action: 'fleet',    icon: 'bus'    },
    { label: 'View Bookings',   action: 'bookings', icon: 'ticket' },
    { label: 'Process Refund',  action: 'claims',   icon: 'refund' },
    { label: 'Generate Report', action: 'reports',  icon: 'report' },
  ];

  // Security alerts
  securityAlerts: SecurityAlert[] = [];
  unreadAlertsCount = 0;

  // Dynamic KPI cards
  kpiCards: KpiCard[] = [
    { title: 'Active Users',      value: '—', change: 0, color: 'bg-primary', icon: 'users'  },
    { title: 'On-Time Rate',      value: '—', change: 0, color: 'bg-success', icon: 'clock'  },
    { title: 'Avg Ticket Price',  value: '—', change: 0, color: 'bg-info',    icon: 'tag'    },
    { title: 'Fleet Utilization', value: '—', change: 0, color: 'bg-warning', icon: 'bus'    },
  ];

  constructor(
    private router: Router,
    private http: HttpClient,
    private securityService: SecurityService
  ) {}

  ngOnInit(): void {
    this.loadInsights();
    this.loadSecurityAlerts();
  }

  // ── Insights ──────────────────────────────────────────────────
  loadInsights(): void {
    this.insightsLoading = true;
    this.insightsError = '';
    this.http.get<InsightsResponse>(this.insightsUrl).subscribe({
      next: (data) => {
        this.insights        = data;
        this.insightsLoading = false;
        this.lastRefreshed   = new Date();
      },
      error: () => {
        this.insightsError   = 'Could not reach booking service.';
        this.insightsLoading = false;
      }
    });
  }

  // ── Security alerts ───────────────────────────────────────────
  loadSecurityAlerts(): void {
    this.securityService.getAlerts(false).subscribe({
      next: (alerts) => {
        this.securityAlerts    = alerts.slice(0, 10);
        this.unreadAlertsCount = alerts.filter(a => !a.isRead).length;
      },
      error: (err) => console.error('Failed to load security alerts:', err)
    });
  }

  markAlertAsRead(alert: SecurityAlert): void {
    if (alert.isRead) return;
    this.securityService.markAsRead(alert.id).subscribe(() => {
      alert.isRead = true;
      this.unreadAlertsCount--;
    });
  }

  navigateTo(action: string): void {
    this.router.navigate(['/backoffice', action]);
  }

  // ── KPI helpers ───────────────────────────────────────────────
  get bookingsToday(): number {
    if (!this.insights?.last7Days?.length) return 0;
    return this.insights.last7Days[this.insights.last7Days.length - 1].bookings;
  }

  get revenueToday(): number {
    if (!this.insights?.last7Days?.length) return 0;
    return Number(this.insights.last7Days[this.insights.last7Days.length - 1].revenue);
  }

  // ── Chart helpers ─────────────────────────────────────────────
  get chartMax(): number {
    if (!this.insights) return 1;
    return Math.max(...this.insights.last7Days.map(d => d.bookings), 1);
  }

  getBarHeight(val: number): number {
    return Math.round((val / this.chartMax) * 100);
  }

  getCancelHeight(val: number): number {
    return Math.round((val / this.chartMax) * 100);
  }

  get revenueMax(): number {
    if (!this.insights) return 1;
    return Math.max(...this.insights.last7Days.map(d => Number(d.revenue)), 1);
  }

  getRevenueHeight(rev: number): number {
    return Math.round((Number(rev) / this.revenueMax) * 100);
  }

  formatDay(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-US', { weekday: 'short' });
  }

  // ── Donut ─────────────────────────────────────────────────────
  get donutSegments(): Array<{ label: string; count: number; color: string; pct: number }> {
    if (!this.insights) return [];
    const total = this.insights.totalBookings || 1;
    return [
      { label: 'Confirmed',      count: this.insights.confirmedBookings,    color: '#10b981', pct: this.insights.confirmedBookings    / total * 100 },
      { label: 'Pending',        count: this.insights.pendingBookings,       color: '#f59e0b', pct: this.insights.pendingBookings       / total * 100 },
      { label: 'Cancelled',      count: this.insights.cancelledBookings,     color: '#6366f1', pct: this.insights.cancelledBookings     / total * 100 },
      { label: 'Payment Failed', count: this.insights.paymentFailedBookings, color: '#ef4444', pct: this.insights.paymentFailedBookings / total * 100 },
    ].filter(s => s.count > 0);
  }

  get donutGradient(): string {
    let acc = 0;
    const parts = this.donutSegments.map(s => {
      const start = acc;
      acc += s.pct;
      return `${s.color} ${start.toFixed(1)}% ${acc.toFixed(1)}%`;
    });
    return `conic-gradient(${parts.join(', ')})`;
  }

  // ── Top schedules ─────────────────────────────────────────────
  scheduleBarWidth(s: ScheduleStat): number {
    const max = this.insights?.topSchedules[0]?.totalBookings || 1;
    return Math.round((s.totalBookings / max) * 100);
  }

  confirmationRate(s: ScheduleStat): number {
    if (!s.totalBookings) return 0;
    return Math.round((s.confirmedBookings / s.totalBookings) * 100);
  }

  // ── AI alert helpers ──────────────────────────────────────────
  alertIcon(type: string): string {
    const map: Record<string, string> = {
      HIGH_CANCELLATION_RATE: '📉',
      DEMAND_SPIKE:           '📈',
      LOW_CONFIRMATION_RATE:  '⚠️',
      HIGH_PAYMENT_FAILURES:  '💳',
      NO_BOOKINGS_TODAY:      '🔕',
    };
    return map[type] || '🔔';
  }

  alertClass(severity: string): string {
    return `alert-${severity.toLowerCase()}`;
  }

  // ── Dynamic KPI icon paths ────────────────────────────────────
  getIconPath(icon: string): string {
    const paths: Record<string, string> = {
      users:   'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M23 21v-2a4 4 0 0 1-4-3.87M16 3.13a4 4 0 0 1 0 7.75M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
      clock:   'M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zM12 6v6l4 2',
      tag:     'M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82zM7 7h.01',
      bus:     'M8 6v6M16 6v6M2 12h20M7 18h10a4 4 0 0 0 4-4V8a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v6a4 4 0 0 0 4 4zM8 18v2M16 18v2',
      default: 'M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2z',
    };
    return paths[icon] || paths['default'];
  }
}