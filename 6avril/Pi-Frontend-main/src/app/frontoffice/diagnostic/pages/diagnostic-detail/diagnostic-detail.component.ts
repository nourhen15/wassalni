// src/app/frontoffice/diagnostic/pages/diagnostic-detail/diagnostic-detail.component.ts

import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DiagnosticService } from '../../services/diagnostic.service';
import { DiagnosticResponse, scoreClass, labelMoteur, labelPneu, labelHuile } from '../../model/diagnostic.model';

@Component({
  selector: 'app-diagnostic-detail',
  templateUrl: './diagnostic-detail.component.html',
  
})
export class DiagnosticDetailComponent implements OnInit {

  // ✅ Initialisé à null — toutes les propriétés du template accèdent via diagnostic?.xxx
  diagnostic:  DiagnosticResponse | null = null;
  loading      = false;
  errorMessage = '';

  // Méthodes qui wrappent les helpers
  scoreClass(s?: number)  { return scoreClass(s);  }
  labelMoteur(v: any)     { return labelMoteur(v);  }
  labelPneu(v: any)       { return labelPneu(v);    }
  labelHuile(v: any)      { return labelHuile(v);   }

  constructor(
    private diagnosticService: DiagnosticService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.load(id);
    } else {
      this.router.navigate(['/frontoffice/diagnostic']);
    }
  }

  load(id: string): void {
    this.loading = true;
    this.diagnosticService.getById(id).subscribe({
      next:  (d) => { this.diagnostic = d; this.loading = false; },
      error: (e) => { this.errorMessage = e.error?.message || 'Failed to load'; this.loading = false; }
    });
  }

  goBack(): void { this.router.navigate(['/frontoffice/diagnostic']); }

  scoreLabel(score?: number): string {
    if (score == null) return '—';
    if (score >= 80) return score + '/100 — Good';
    if (score >= 50) return score + '/100 — Medium';
    return score + '/100 — Critical';
  }
}