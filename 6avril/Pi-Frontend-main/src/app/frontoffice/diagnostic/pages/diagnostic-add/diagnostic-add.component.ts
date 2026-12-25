// src/app/frontoffice/diagnostic/pages/diagnostic-add/diagnostic-add.component.ts

import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { DiagnosticService } from '../../services/diagnostic.service';
import {
  DiagnosticDTO,
  EtatMoteur,
  EtatPneu,
  NiveauHuile
} from '../../model/diagnostic.model';

@Component({
  selector: 'app-diagnostic-add',
  templateUrl: './diagnostic-add.component.html',
  styleUrls: ['./diagnostic-add.component.css']
})
export class DiagnosticAddComponent {

  form: DiagnosticDTO = {
    busId:       0,
    kilometrage:  0,
    etatMoteur:  EtatMoteur.OK,
    etatPneu:    EtatPneu.BON,
    niveauHuile: NiveauHuile.NORMAL,
    remarque:    ''
  };

  isSubmitting      = false;
  submissionMessage = '';
  submissionError   = '';

  moteurOptions = [
    { value: EtatMoteur.OK,       label: 'OK'       },
    { value: EtatMoteur.PROBLEME, label: 'Problème' },
    { value: EtatMoteur.PANNE,    label: 'Panne'    }
  ];

  pneuOptions = [
    { value: EtatPneu.BON,     label: 'Bon'     },
    { value: EtatPneu.MOYEN,   label: 'Moyen'   },
    { value: EtatPneu.MAUVAIS, label: 'Mauvais' }
  ];

  huileOptions = [
    { value: NiveauHuile.NORMAL, label: 'Normal' },
    { value: NiveauHuile.MOYEN,  label: 'Moyen'  },
    { value: NiveauHuile.BAS,    label: 'Bas'    }
  ];

  constructor(
    private diagnosticService: DiagnosticService,
    private router: Router
  ) {}

  onSubmit(): void {
    if (this.isSubmitting) return;
    this.submissionError = '';
    this.submissionMessage = '';

    if (!this.form.busId) {
      this.submissionError = 'Bus ID is required.';
      return;
    }
    if (this.form.kilometrage < 0) {
      this.submissionError = 'Mileage cannot be negative.';
      return;
    }

    this.isSubmitting = true;

    this.diagnosticService.createDiagnostic(this.form).subscribe({
      next: (response) => {
        let msg = 'Diagnostic submitted!';
        if (response.scoreSante != null) {
          msg += ' Health score: ' + response.scoreSante + '/100';
          if (response.scoreSante < 50) {
            msg += ' — Critical! Maintenance triggered automatically.';
          }
        }
        this.submissionMessage = msg;
        this.isSubmitting = false;
        setTimeout(() => this.router.navigate(['/frontoffice/diagnostic']), 2000);
      },
      error: (err) => {
        if (err.status === 401)      this.submissionError = 'Authentication error.';
        else if (err.status === 400) this.submissionError = 'Invalid data.';
        else if (err.status === 0)   this.submissionError = 'Network error.';
        else                         this.submissionError = err.error?.message || 'Failed to submit.';
        this.isSubmitting = false;
      }
    });
  }

  onCancel(): void {
    this.router.navigate(['/frontoffice/diagnostic']);
  }
}