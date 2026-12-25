import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { BillingService } from '../../billing.service';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

export interface PaymentStatsResponse {
  totalRevenue: number;
  totalPayments: number;
  completedPayments: number;
  failedPayments: number;
  refundedPayments: number;
  blockedByFraud: number;
  revenueByDay: { [key: string]: number };
  paymentsByStatus: { [key: string]: number };
  riskDistribution: { [key: string]: number };
  recentTransactions: RecentPayment[];
}

export interface RecentPayment {
  paymentId: string;
  amount: number;
  currency: string;
  status: string;
  riskLevel: string;
  fraudScore: number;
  method: string;
  createdAt: string;
}

@Component({
  selector: 'app-payment-stats',
  templateUrl: './stats.component.html',
  styleUrls: ['./stats.component.css']
})
export class PaymentStatsComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('revenueChart') revenueChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('statusChart') statusChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('riskChart') riskChartRef!: ElementRef<HTMLCanvasElement>;

  stats: PaymentStatsResponse | null = null;
  loading = true;
  error = '';

  private revenueChart: Chart | null = null;
  private statusChart: Chart | null = null;
  private riskChart: Chart | null = null;

  constructor(private billingService: BillingService) {}

  ngOnInit(): void {
    this.loadStats();
  }

  ngAfterViewInit(): void {}

  ngOnDestroy(): void {
    this.revenueChart?.destroy();
    this.statusChart?.destroy();
    this.riskChart?.destroy();
  }

  loadStats(): void {
    this.loading = true;
    this.billingService.getPaymentStats().subscribe({
      next: (data) => {
        this.stats = data;
        this.loading = false;
        setTimeout(() => this.renderCharts(), 100);
      },
      error: (err) => {
        this.error = 'Failed to load payment statistics';
        this.loading = false;
        console.error('Stats error:', err);
      }
    });
  }

  private renderCharts(): void {
    if (!this.stats) return;
    this.renderRevenueChart();
    this.renderStatusChart();
    this.renderRiskChart();
  }

  private renderRevenueChart(): void {
    if (!this.revenueChartRef || !this.stats) return;

    const labels = Object.keys(this.stats.revenueByDay);
    const data = Object.values(this.stats.revenueByDay);

    this.revenueChart = new Chart(this.revenueChartRef.nativeElement, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Revenue (TND)',
          data,
          borderColor: '#6366f1',
          backgroundColor: 'rgba(99, 102, 241, 0.1)',
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#6366f1',
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          pointRadius: 5,
          pointHoverRadius: 7
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(0,0,0,0.05)' },
            ticks: { font: { size: 11 } }
          },
          x: {
            grid: { display: false },
            ticks: { font: { size: 11 } }
          }
        }
      }
    });
  }

  private renderStatusChart(): void {
    if (!this.statusChartRef || !this.stats) return;

    const labels = Object.keys(this.stats.paymentsByStatus);
    const data = Object.values(this.stats.paymentsByStatus);
    const colors = ['#10b981', '#ef4444', '#f59e0b', '#6366f1', '#8b5cf6'];

    this.statusChart = new Chart(this.statusChartRef.nativeElement, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: colors,
          borderWidth: 0,
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { padding: 16, usePointStyle: true, pointStyle: 'circle', font: { size: 11 } }
          }
        }
      }
    });
  }

  private renderRiskChart(): void {
    if (!this.riskChartRef || !this.stats) return;

    const labels = Object.keys(this.stats.riskDistribution);
    const data = Object.values(this.stats.riskDistribution);
    const colors = ['#10b981', '#f59e0b', '#ef4444', '#94a3b8'];

    this.riskChart = new Chart(this.riskChartRef.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Payments',
          data,
          backgroundColor: colors,
          borderRadius: 6,
          borderSkipped: false,
          barThickness: 40
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(0,0,0,0.05)' },
            ticks: { stepSize: 1, font: { size: 11 } }
          },
          x: {
            grid: { display: false },
            ticks: { font: { size: 11, weight: 'bold' as const } }
          }
        }
      }
    });
  }

  getStatusClass(status: string): string {
    const map: { [key: string]: string } = {
      'COMPLETED': 'badge-success',
      'FAILED': 'badge-danger',
      'REFUNDED': 'badge-warning',
      'PARTIALLY_REFUNDED': 'badge-warning',
      'PROCESSING': 'badge-info',
      'INITIATED': 'badge-secondary'
    };
    return map[status] || 'badge-secondary';
  }

  getRiskClass(risk: string): string {
    const map: { [key: string]: string } = {
      'LOW': 'risk-low',
      'MEDIUM': 'risk-medium',
      'HIGH': 'risk-high',
      'UNKNOWN': 'risk-unknown'
    };
    return map[risk] || 'risk-unknown';
  }

  downloadReceipt(paymentId: string): void {
    this.billingService.downloadReceipt(paymentId).subscribe({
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
        alert('Failed to download receipt.');
      }
    });
  }
}
