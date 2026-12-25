// src/app/frontoffice/diagnostic/pages/diagnostic/diagnostic.component.ts

import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { DiagnosticService } from '../../services/diagnostic.service';
import { DiagnosticResponse, scoreClass, labelMoteur, labelPneu, labelHuile } from '../../model/diagnostic.model';

@Component({
  selector: 'app-diagnostic',
  templateUrl: './diagnostic.component.html',
  styleUrls: ['./diagnostic.component.css']
})
export class DiagnosticComponent implements OnInit {

  diagnostics:  DiagnosticResponse[] = [];
  currentPage   = 1;
  pageSize      = 8;
  loading       = false;
  errorMessage  = '';

  // Exposer helpers — méthodes du composant qui appellent les fonctions pures
  scoreClass(s?: number)  { return scoreClass(s);  }
  labelMoteur(v: any)     { return labelMoteur(v);  }
  labelPneu(v: any)       { return labelPneu(v);    }
  labelHuile(v: any)      { return labelHuile(v);   }

  constructor(private diagnosticService: DiagnosticService, private router: Router) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.errorMessage = '';
    this.diagnosticService.getAll().subscribe({
      next:  (data) => { this.diagnostics = data; this.loading = false; },
      error: (err)  => { this.errorMessage = err.error?.message || 'Failed to load'; this.loading = false; }
    });
  }

  viewDetails(id: string): void  { this.router.navigate(['/frontoffice/diagnostic/detail', id]); }
  addNew(): void                  { this.router.navigate(['/frontoffice/diagnostic/add']); }

  delete(id: string): void {
    if (!confirm('Delete this diagnostic?')) return;
    this.diagnosticService.delete(id).subscribe({
      next:  () =>  this.load(),
      error: (err) => alert('Delete failed: ' + (err.error?.message || err.message))
    });
  }

  scoreLabel(score?: number): string {
    if (score == null) return '—';
    return score + '/100';
  }

  get paginated(): DiagnosticResponse[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.diagnostics.slice(start, start + this.pageSize);
  }
  prev(): void { if (this.currentPage > 1) this.currentPage--; }
  next(): void { if (this.currentPage * this.pageSize < this.diagnostics.length) this.currentPage++; }
}