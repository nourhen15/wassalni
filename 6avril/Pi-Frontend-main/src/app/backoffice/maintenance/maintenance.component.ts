import { Component, OnInit } from '@angular/core';
import {
  MaintenanceService,
  MaintenanceResponse,
  MaintenanceDTO
} from './services/maintenance.service';
import { AuthService } from '../../shared/services/auth.service';

@Component({
  selector: 'app-maintenance',
  templateUrl: './maintenance.component.html',
  styleUrls: ['./maintenance.component.css']
})
export class MaintenanceComponent implements OnInit {

  searchQuery = '';
  isLoading = false;
  errorMessage = '';

  maintenances: MaintenanceResponse[] = [];
  filteredMaintenances: MaintenanceResponse[] = [];

  // Modal création
  showCreateModal = false;
  isCreating = false;
  createForm: MaintenanceDTO = {
    busId: 0,
    diagnosticId: '',
    type: 'PREVENTIVE',
    description: ''
  };

  // Modal détail
  showDetailModal = false;
  selectedMaintenance: MaintenanceResponse | null = null;

  typeOptions = [
    { value: 'PREVENTIVE', label: 'Preventive' },
    { value: 'CORRECTIVE', label: 'Corrective' },
  ];

  constructor(
    private maintenanceService: MaintenanceService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.maintenanceService.getAll().subscribe({
      next: (data) => {
        this.maintenances = data;
        this.filteredMaintenances = data;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Failed to load maintenances.';
        this.isLoading = false;
      }
    });
  }

  filterMaintenances(): void {
    if (!this.searchQuery) {
      this.filteredMaintenances = this.maintenances;
      return;
    }
    const q = this.searchQuery.toLowerCase();
    this.filteredMaintenances = this.maintenances.filter(m =>
      m.busId.valueOf().toString().includes(q) ||
      m.type.toLowerCase().includes(q) ||
      m.description.toLowerCase().includes(q) ||
      m.statut.toLowerCase().includes(q)
    );
  }

  // ── Création ──────────────────────────────────────
  openCreateModal(): void {
    this.createForm = {
      busId: 0,
      diagnosticId: '',
      type: 'PREVENTIVE',
      description: ''
    };
    this.showCreateModal = true;
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
  }

  submitCreate(): void {
    if (!this.createForm.busId || !this.createForm.description) return;

    this.isCreating = true;
    const dto: MaintenanceDTO = {
      busId: this.createForm.busId,
      type: this.createForm.type,
      description: this.createForm.description,
      diagnosticId: this.createForm.diagnosticId || undefined
    };

    this.maintenanceService.create(dto).subscribe({
      next: () => {
        this.isCreating = false;
        this.closeCreateModal();
        this.load();
      },
      error: () => {
        this.errorMessage = 'Failed to create maintenance.';
        this.isCreating = false;
      }
    });
  }

  // ── Détail ──────────────────────────────────────
  openDetail(m: MaintenanceResponse): void {
    this.selectedMaintenance = m;
    this.showDetailModal = true;
  }

  closeDetail(): void {
    this.showDetailModal = false;
    this.selectedMaintenance = null;
  }

  // ── Actions statut ──────────────────────────────
  startMaintenance(id: string): void {
    this.maintenanceService.start(id).subscribe({
      next: () => this.load(),
      error: () => { this.errorMessage = 'Failed to start maintenance.'; }
    });
  }

  completeMaintenance(id: string): void {
    this.maintenanceService.complete(id).subscribe({
      next: () => this.load(),
      error: () => { this.errorMessage = 'Failed to complete maintenance.'; }
    });
  }

  deleteMaintenance(id: string): void {
    if (!confirm('Delete this maintenance?')) return;
    this.maintenanceService.delete(id).subscribe({
      next: () => this.load(),
      error: () => { this.errorMessage = 'Failed to delete maintenance.'; }
    });
  }

  // ── Helpers ──────────────────────────────────────
  getStatusColor(statut: string): string {
    const map: Record<string, string> = {
      EN_ATTENTE: 'badge-warning',
      EN_COURS:   'badge-info',
      TERMINE:    'badge-success'
    };
    return map[statut] ?? 'badge-secondary';
  }

  getStatusLabel(statut: string): string {
    const map: Record<string, string> = {
      EN_ATTENTE: 'En Attente',
      EN_COURS:   'En Cours',
      TERMINE:    'Terminé'
    };
    return map[statut] ?? statut;
  }

  getTypeLabel(type: string): string {
    const map: Record<string, string> = {
      PREVENTIVE: 'Preventive',
      CORRECTIVE: 'Corrective',
      URGENTE:    'Urgent'
    };
    return map[type] ?? type;
  }

  getTypeColor(type: string): string {
    const map: Record<string, string> = {
      PREVENTIVE: 'priority-success',
      CORRECTIVE: 'priority-warning',
      URGENTE:    'priority-danger'
    };
    return map[type] ?? 'priority-secondary';
  }

  formatDate(date?: string): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  }

  getByStatus(statut: string): MaintenanceResponse[] {
    return this.maintenances.filter(m => m.statut === statut);
  }
}