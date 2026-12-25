import { Component, OnInit } from '@angular/core';
import { ComplaintsService } from '../../frontoffice/complaints/services/complaints.service';
import { CommentService } from './services/comment.service';
import { AuthService } from '../../shared/services/auth.service';
import { Reclamation } from '../../frontoffice/complaints/models/reclamation';
import { CommentResponse } from './models/comment.model';
import { ReclamationStatus, ReclamationType, ReclamationPriority } from '../../frontoffice/complaints/models/enums';

@Component({
  selector: 'app-claims',
  templateUrl: './claims.component.html',
  styleUrls: ['./claims.component.css']
})
export class ClaimsComponent implements OnInit {

  searchQuery = '';
  isLoading = false;
  errorMessage = '';

  reclamations: Reclamation[] = [];
  filteredReclamations: Reclamation[] = [];

  // Modal
  showModal = false;
  selectedReclamation: Reclamation | null = null;
  comments: CommentResponse[] = [];
  isLoadingComments = false;
  replyMessage = '';
  // ✅ IA Properties
suggestedReply: string | null = null;
isSuggestingReply = false;

// ✅ Générer une suggestion de réponse
suggestReply(): void {
  if (!this.selectedReclamation) return;
  
  this.isSuggestingReply = true;
  this.errorMessage = '';
  
  this.commentService.suggestReply(
    this.selectedReclamation.description,
    this.selectedReclamation.type,
    this.selectedReclamation.priority
  ).subscribe({
    next: (result) => {
      this.suggestedReply = result.suggested_response;
      this.replyMessage = result.suggested_response;  // Pré-remplir
      this.isSuggestingReply = false;
    },
    error: () => {
      this.isSuggestingReply = false;
      this.errorMessage = 'Failed to generate AI suggestion.';
    }
  });
}
  isSending = false;

  // Enums
  ReclamationStatus = ReclamationStatus;
  ReclamationType = ReclamationType;
  ReclamationPriority = ReclamationPriority;

  statusOptions = [
    { value: ReclamationStatus.OPEN, label: 'Open' },
    { value: ReclamationStatus.IN_PROGRESS, label: 'In Progress' },
    { value: ReclamationStatus.CLOSED, label: 'Closed' }
  ];

  typeOptions = [
    { value: ReclamationType.DELAY, label: 'Service Delay' },
    { value: ReclamationType.SEAT_ISSUE, label: 'Seat Issue' },
    { value: ReclamationType.CLEANLINESS, label: 'Cleanliness' },
    { value: ReclamationType.STAFF_BEHAVIOR, label: 'Staff Behavior' },
    { value: ReclamationType.TECHNICAL_PROBLEM, label: 'Technical Problem' },
    { value: ReclamationType.PAYMENT, label: 'Payment Issue' }
  ];

  selectedStatus = '';
  selectedType = '';

  constructor(
    private complaintsService: ComplaintsService,
    private commentService: CommentService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadReclamations();
  }

  loadReclamations(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.complaintsService.getAll().subscribe({
      next: (data) => {
        this.reclamations = data;
        this.filteredReclamations = data;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Failed to load reclamations.';
        this.isLoading = false;
      }
    });
  }

  filterReclamations(): void {
    let filtered = this.reclamations;

    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      filtered = filtered.filter(r =>
        r.title?.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.bookingId?.toLowerCase().includes(q)
      );
    }

    if (this.selectedStatus) {
      filtered = filtered.filter(r => r.status === this.selectedStatus);
    }

    if (this.selectedType) {
      filtered = filtered.filter(r => r.type === this.selectedType);
    }

    this.filteredReclamations = filtered;
  }

  // ✅ Ouvrir le modal avec les détails et commentaires
  openModal(reclamation: Reclamation): void {
    this.selectedReclamation = reclamation;
    this.showModal = true;
    this.replyMessage = '';
    this.comments = [];
    this.loadComments(reclamation.id!);
  }

  closeModal(): void {
    this.showModal = false;
    this.selectedReclamation = null;
    this.comments = [];
    this.replyMessage = '';
  }

  loadComments(reclamationId: string): void {
    this.isLoadingComments = true;
    this.commentService.getByReclamation(reclamationId).subscribe({
      next: (data) => {
        this.comments = data;
        this.isLoadingComments = false;
      },
      error: () => {
        this.isLoadingComments = false;
      }
    });
  }

  // ✅ Admin envoie une réponse
  sendReply(): void {
    if (!this.replyMessage.trim() || !this.selectedReclamation) return;

    const adminId = this.authService.getCurrentUserId();
    if (!adminId) return;

    this.isSending = true;

    this.commentService.create({
      reclamationId: this.selectedReclamation.id!,
      userId: adminId,
      message: this.replyMessage.trim()
    }).subscribe({
      next: (comment) => {
        this.comments.push(comment);
        this.replyMessage = '';
        this.isSending = false;
        this.suggestedReply = null;  // Ajouter cette ligne après this.isSending = true;

        // Passer automatiquement en IN_PROGRESS si OPEN
        if (this.selectedReclamation?.status === ReclamationStatus.OPEN) {
          this.updateReclamationStatus(
            this.selectedReclamation.id!,
            ReclamationStatus.IN_PROGRESS
          );
        }
      },
      error: () => {
        this.isSending = false;
        this.errorMessage = 'Failed to send reply.';
      }
    });
  }

  updateReclamationStatus(id: string, newStatus: ReclamationStatus): void {
    this.complaintsService.updateStatus(id, newStatus).subscribe({
      next: () => {
        // Mettre à jour localement aussi
        if (this.selectedReclamation?.id === id) {
          this.selectedReclamation.status = newStatus;
        }
        const r = this.reclamations.find(r => r.id === id);
        if (r) r.status = newStatus;
        this.filterReclamations();
      },
      error: () => {
        this.errorMessage = 'Failed to update status.';
      }
    });
  }

  deleteReclamation(id: string): void {
    if (!confirm('Are you sure you want to delete this reclamation?')) return;

    this.complaintsService.delete(id).subscribe({
      next: () => this.loadReclamations(),
      error: () => {
        this.errorMessage = 'Failed to delete reclamation.';
      }
    });
  }

  deleteComment(commentId: string): void {
    this.commentService.delete(commentId).subscribe({
      next: () => {
        this.comments = this.comments.filter(c => c.id !== commentId);
      },
      error: () => {
        this.errorMessage = 'Failed to delete comment.';
      }
    });
  }

  formatDate(date?: string): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  }

  formatDateTime(date?: string): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('en-US', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  getStatusColor(status?: ReclamationStatus): string {
    if (!status) return 'badge-secondary';
    const map: Record<ReclamationStatus, string> = {
      [ReclamationStatus.OPEN]: 'badge-warning',
      [ReclamationStatus.IN_PROGRESS]: 'badge-info',
      [ReclamationStatus.CLOSED]: 'badge-success'
    };
    return map[status] ?? 'badge-secondary';
  }

  getPriorityColor(priority?: ReclamationPriority): string {
    if (!priority) return 'priority-secondary';
    const map: Record<ReclamationPriority, string> = {
      [ReclamationPriority.LOW]: 'priority-success',
      [ReclamationPriority.MEDIUM]: 'priority-warning',
      [ReclamationPriority.HIGH]: 'priority-danger',
      [ReclamationPriority.URGENT]: 'priority-danger'
    };
    return map[priority] ?? 'priority-secondary';
  }

  getTypeLabel(type: ReclamationType): string {
    const map: Record<ReclamationType, string> = {
      [ReclamationType.DELAY]: 'Service Delay',
      [ReclamationType.SEAT_ISSUE]: 'Seat Issue',
      [ReclamationType.CLEANLINESS]: 'Cleanliness',
      [ReclamationType.STAFF_BEHAVIOR]: 'Staff Behavior',
      [ReclamationType.TECHNICAL_PROBLEM]: 'Technical Problem',
      [ReclamationType.PAYMENT]: 'Payment Issue'
    };
    return map[type] ?? type;
  }

  getStatusLabel(status?: ReclamationStatus): string {
    if (!status) return 'Unknown';
    const map: Record<ReclamationStatus, string> = {
      [ReclamationStatus.OPEN]: 'Open',
      [ReclamationStatus.IN_PROGRESS]: 'In Progress',
      [ReclamationStatus.CLOSED]: 'Closed'
    };
    return map[status] ?? status;
  }

  getPriorityLabel(priority?: ReclamationPriority): string {
    if (!priority) return 'Unknown';
    const map: Record<ReclamationPriority, string> = {
      [ReclamationPriority.LOW]: 'Low',
      [ReclamationPriority.MEDIUM]: 'Medium',
      [ReclamationPriority.HIGH]: 'High',
      [ReclamationPriority.URGENT]: 'Urgent'
    };
    return map[priority] ?? priority;
  }

  getReclamationsByStatus(status: ReclamationStatus): Reclamation[] {
    return this.reclamations.filter(r => r.status === status);
  }
}