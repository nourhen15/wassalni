import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { MaintenanceService, MaintenanceResponse } from '../services/maintenance.service';
import { HttpClient } from '@angular/common/http';
import { environment } from './../../../../environments/environment';
import { DiagnosticResponse } from '../../../frontoffice/diagnostic/model/diagnostic.model';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-maintenance-report',
  templateUrl: './maintenance-report.component.html',
  styleUrls: ['./maintenance-report.component.css']
})
export class MaintenanceReportComponent implements OnInit, OnDestroy {
  private readonly apiUrl = 
  `${environment.apiBaseUrl}/api/v1/diagnostic/maintenances`;

  @ViewChild('statutChart')    statutChartRef!:    ElementRef<HTMLCanvasElement>;
  @ViewChild('typeChart')      typeChartRef!:      ElementRef<HTMLCanvasElement>;
  @ViewChild('monthChart')     monthChartRef!:     ElementRef<HTMLCanvasElement>;
  @ViewChild('scoreChart')     scoreChartRef!:     ElementRef<HTMLCanvasElement>;
  @ViewChild('moteurChart')    moteurChartRef!:    ElementRef<HTMLCanvasElement>;

  today = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });

  maintenances:  MaintenanceResponse[] = [];
  diagnostics:   DiagnosticResponse[]  = [];
  isLoading      = true;
  errorMessage   = '';
  isExporting    = false;

  // KPIs
  totalMaintenances  = 0;
  enAttente          = 0;
  enCours            = 0;
  termine            = 0;
  avgScore           = 0;
  criticalBuses      = 0;

  private charts: Chart[] = [];

  private readonly diagUrl =
    `${environment.apiBaseUrl}/api/v1/diagnostic/diagnostics`;

  constructor(
    private maintenanceService: MaintenanceService,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  ngOnDestroy(): void {
    this.charts.forEach(c => c.destroy());
  }

  loadData(): void {
    this.isLoading = true;

    // Load both in parallel
    let mDone = false, dDone = false;

    this.maintenanceService.getAll().subscribe({
      next: (data) => {
        this.maintenances = data;
        this.computeMaintenanceKPIs();
        mDone = true;
        if (dDone) { this.isLoading = false; setTimeout(() => this.buildCharts(), 100); }
      },
      error: () => { this.errorMessage = 'Failed to load maintenances.'; this.isLoading = false; }
    });

    this.http.get<DiagnosticResponse[]>(this.diagUrl).subscribe({
      next: (data) => {
        this.diagnostics = data;
        this.computeDiagnosticKPIs();
        dDone = true;
        if (mDone) { this.isLoading = false; setTimeout(() => this.buildCharts(), 100); }
      },
      error: () => { dDone = true; if (mDone) { this.isLoading = false; setTimeout(() => this.buildCharts(), 100); } }
    });
  }

  private computeMaintenanceKPIs(): void {
    this.totalMaintenances = this.maintenances.length;
    this.enAttente = this.maintenances.filter(m => m.statut === 'EN_ATTENTE').length;
    this.enCours   = this.maintenances.filter(m => m.statut === 'EN_COURS').length;
    this.termine   = this.maintenances.filter(m => m.statut === 'TERMINE').length;
  }

  private computeDiagnosticKPIs(): void {
    const scores = this.diagnostics
      .map(d => d.scoreSante)
      .filter((s): s is number => s != null);
    this.avgScore     = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    this.criticalBuses = this.diagnostics.filter(d => (d.scoreSante ?? 100) < 50).length;
  }

  private buildCharts(): void {
    this.charts.forEach(c => c.destroy());
    this.charts = [];

    this.buildStatutChart();
    this.buildTypeChart();
    this.buildMonthChart();
    this.buildScoreChart();
    this.buildMoteurChart();
  }

  private buildStatutChart(): void {
    if (!this.statutChartRef) return;
    const c = new Chart(this.statutChartRef.nativeElement, {
      type: 'doughnut',
      data: {
        labels: ['En Attente', 'En Cours', 'Terminé'],
        datasets: [{
          data: [this.enAttente, this.enCours, this.termine],
          backgroundColor: ['#f59e0b', '#3b82f6', '#10b981'],
          borderWidth: 0,
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { padding: 16, font: { size: 12 } } }
        },
        cutout: '65%'
      }
    });
    this.charts.push(c);
  }

  private buildTypeChart(): void {
    if (!this.typeChartRef) return;
    const counts = {
      PREVENTIVE: this.maintenances.filter(m => m.type === 'PREVENTIVE').length,
      CORRECTIVE: this.maintenances.filter(m => m.type === 'CORRECTIVE').length,
      URGENTE:    this.maintenances.filter(m => m.type === 'URGENTE').length,
    };
    const c = new Chart(this.typeChartRef.nativeElement, {
      type: 'bar',
      data: {
        labels: ['Préventive', 'Corrective', 'Urgente'],
        datasets: [{
          label: 'Maintenances',
          data: [counts.PREVENTIVE, counts.CORRECTIVE, counts.URGENTE],
          backgroundColor: ['rgba(16,185,129,0.8)', 'rgba(59,130,246,0.8)', 'rgba(239,68,68,0.8)'],
          borderRadius: 8,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: 'rgba(0,0,0,0.05)' } },
          x: { grid: { display: false } }
        }
      }
    });
    this.charts.push(c);
  }

  private buildMonthChart(): void {
    if (!this.monthChartRef) return;
    const months = this.getLast6Months();
    const data = months.map(m => this.maintenances.filter(mx => {
      const d = new Date(mx.dateCreation);
      return d.getMonth() === m.month && d.getFullYear() === m.year;
    }).length);

    const c = new Chart(this.monthChartRef.nativeElement, {
      type: 'line',
      data: {
        labels: months.map(m => m.label),
        datasets: [{
          label: 'Maintenances créées',
          data,
          borderColor: '#6366f1',
          backgroundColor: 'rgba(99,102,241,0.1)',
          borderWidth: 2.5,
          pointBackgroundColor: '#6366f1',
          pointRadius: 5,
          tension: 0.4,
          fill: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: 'rgba(0,0,0,0.05)' } },
          x: { grid: { display: false } }
        }
      }
    });
    this.charts.push(c);
  }

  private buildScoreChart(): void {
    if (!this.scoreChartRef || this.diagnostics.length === 0) return;
    const months = this.getLast6Months();
    const data = months.map(m => {
      const diags = this.diagnostics.filter(d => {
        const dt = new Date(d.dateDiagnostic);
        return dt.getMonth() === m.month && dt.getFullYear() === m.year && d.scoreSante != null;
      });
      if (!diags.length) return null;
      return Math.round(diags.reduce((a, d) => a + (d.scoreSante ?? 0), 0) / diags.length);
    });

    const c = new Chart(this.scoreChartRef.nativeElement, {
      type: 'line',
      data: {
        labels: months.map(m => m.label),
        datasets: [{
          label: 'Score santé moyen',
          data,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16,185,129,0.1)',
          borderWidth: 2.5,
          pointBackgroundColor: '#10b981',
          pointRadius: 5,
          tension: 0.4,
          fill: true,
          spanGaps: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { min: 0, max: 100, grid: { color: 'rgba(0,0,0,0.05)' } },
          x: { grid: { display: false } }
        }
      }
    });
    this.charts.push(c);
  }

  private buildMoteurChart(): void {
    if (!this.moteurChartRef || this.diagnostics.length === 0) return;
    const counts = {
      OK:       this.diagnostics.filter(d => d.etatMoteur === 'OK').length,
      PROBLEME: this.diagnostics.filter(d => d.etatMoteur === 'PROBLEME').length,
      PANNE:    this.diagnostics.filter(d => d.etatMoteur === 'PANNE').length,
    };
    const c = new Chart(this.moteurChartRef.nativeElement, {
      type: 'doughnut',
      data: {
        labels: ['OK', 'Problème', 'Panne'],
        datasets: [{
          data: [counts.OK, counts.PROBLEME, counts.PANNE],
          backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
          borderWidth: 0,
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { padding: 16, font: { size: 12 } } } },
        cutout: '65%'
      }
    });
    this.charts.push(c);
  }

  private getLast6Months(): { label: string; month: number; year: number }[] {
    const result = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      result.push({
        label: d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
        month: d.getMonth(),
        year:  d.getFullYear()
      });
    }
    return result;
  }

  // ── Helpers ──
  getScoreClass(score: number): string {
    if (score >= 80) return 'good';
    if (score >= 50) return 'medium';
    return 'critical';
  }

  formatDate(d?: string): string {
    if (!d) return 'N/A';
    return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  getDuration(m: MaintenanceResponse): string {
    if (!m.dateDebut || !m.dateFin) return 'N/A';
    const ms = new Date(m.dateFin).getTime() - new Date(m.dateDebut).getTime();
    const days = Math.round(ms / 86400000);
    return days === 0 ? '< 1 jour' : `${days} jour${days > 1 ? 's' : ''}`;
  }

  // ── PDF Export ──
  exportPDF(): void {
    this.isExporting = true;
    setTimeout(() => {
      window.print();
      this.isExporting = false;
    }, 300);
  }
}