import { Component, OnInit } from '@angular/core';
import { FleetService } from '@frontoffice/fleet/services/fleet.service';

@Component({
  selector: 'app-proposals',
  templateUrl: './proposals.component.html',
  styleUrls: ['./proposals.component.css']
})
export class ProposalsComponent implements OnInit {

  proposals: any[] = [];
  dismissingIds = new Set<number>();
  runningAnalysis = false;
  analysisMessage = '';
  notification = { show: false, message: '', type: 'success' };

  constructor(private fleetService: FleetService) {}

  ngOnInit(): void {
    this.loadProposals();
  }

  loadProposals(): void {
    this.fleetService.getPendingProposals().subscribe({
      next: data => this.proposals = data,
      error: ()  => this.showNotification('Failed to load proposals', 'error')
    });
  }

  approve(id: number): void {
    this.dismissingIds.add(id);
    this.fleetService.approveProposal(id).subscribe({
      next: () => {
        setTimeout(() => {
          this.proposals = this.proposals.filter(p => p.id !== id);
          this.dismissingIds.delete(id);
          this.showNotification('Proposal approved — schedule created');
        }, 350);
      },
      error: () => {
        this.dismissingIds.delete(id);
        this.showNotification('Failed to approve proposal', 'error');
      }
    });
  }

  dismiss(id: number): void {
    this.dismissingIds.add(id);
    this.fleetService.dismissProposal(id).subscribe({
      next: () => {
        setTimeout(() => {
          this.proposals = this.proposals.filter(p => p.id !== id);
          this.dismissingIds.delete(id);
          this.showNotification('Proposal dismissed');
        }, 350);
      },
      error: () => {
        this.dismissingIds.delete(id);
        this.showNotification('Failed to dismiss proposal', 'error');
      }
    });
  }

  runAnalysis(): void {
    this.runningAnalysis = true;
    this.analysisMessage = '';
    this.fleetService.runAnalysis().subscribe({
      next: () => {
        this.runningAnalysis = false;
        this.showNotification('Analysis complete — refreshing proposals');
        this.loadProposals();
      },
      error: () => {
        this.runningAnalysis = false;
        this.showNotification('Analysis failed', 'error');
      }
    });
  }

  isDismissing(id: number): boolean {
    return this.dismissingIds.has(id);
  }

  normalizeScore(score: number): number {
    return score > 2 ? score : score * 100;
  }

  demandBarWidth(score: number): string {
    return `${Math.min(100, Math.max(0, score))}%`;
  }

  demandBarClass(score: number): string {
    if (score >= 75) return 'bar-high';
    if (score >= 40) return 'bar-mid';
    return 'bar-low';
  }

  formatDateTime(dt: string): string {
    if (!dt) return '—';
    const d = new Date(dt);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      + ' · '
      + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  }

  showNotification(message: string, type: 'success' | 'error' = 'success'): void {
    this.notification = { show: true, message, type };
    setTimeout(() => this.notification.show = false, 3200);
  }
}
