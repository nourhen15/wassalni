
import { Component, OnInit } from '@angular/core';
import { ComplaintsService } from '../services/complaints.service';
import { Reclamation } from '../models/reclamation';
import {  ReclamationStatus } from '../models/enums';

@Component({
  selector: 'app-my-complaints',
  templateUrl: './my-complaints.component.html',
  styleUrl: './my-complaints.component.css'
})



export class MyComplaintsComponent implements OnInit {

  reclamations: Reclamation[] = [];
  isLoading = false;
  errorMessage = '';

  // Modal détail + commentaires
  showModal = false;
  selectedReclamation: Reclamation | null = null;

  constructor(private complaintsService: ComplaintsService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.complaintsService.getMyReclamations().subscribe({
      next: (data) => {
        this.reclamations = data;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Failed to load your complaints.';
        this.isLoading = false;
      }
    });
  }

  openDetail(reclamation: Reclamation): void {
    this.selectedReclamation = reclamation;
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.selectedReclamation = null;
  }

  getStatusClass(status?: ReclamationStatus): string {
    switch (status) {
      case ReclamationStatus.OPEN:        return 'status-open';
      case ReclamationStatus.IN_PROGRESS: return 'status-in-progress';
      case ReclamationStatus.CLOSED:      return 'status-closed';
      default:                            return '';
    }
  }

  getStatusLabel(status?: ReclamationStatus): string {
    switch (status) {
      case ReclamationStatus.OPEN:        return 'Open';
      case ReclamationStatus.IN_PROGRESS: return 'In Progress';
      case ReclamationStatus.CLOSED:      return 'Closed';
      default:                            return 'Unknown';
    }
  }

  formatDate(date?: string): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  }
  
}
