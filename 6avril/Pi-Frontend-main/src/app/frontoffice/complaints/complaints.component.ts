import { Component, OnInit } from '@angular/core';
import { ComplaintsService } from './services/complaints.service';
import { ReclamationDTO } from './models/reclamation';
import { ReclamationType, ReclamationPriority } from './models/enums';

interface IssueType {
  value: ReclamationType;
  label: string;
}

@Component({
  selector: 'app-complaints',
  templateUrl: './complaints.component.html',
  styleUrls: ['./complaints.component.css']
})
export class ComplaintsComponent implements OnInit {

  issueTypes: IssueType[] = [
    { value: ReclamationType.DELAY, label: 'Service Delay' },
    { value: ReclamationType.SEAT_ISSUE, label: 'Seat Issue' },
    { value: ReclamationType.CLEANLINESS, label: 'Cleanliness' },
    { value: ReclamationType.STAFF_BEHAVIOR, label: 'Staff Behavior' },
    { value: ReclamationType.TECHNICAL_PROBLEM, label: 'Technical Problem' },
    { value: ReclamationType.PAYMENT, label: 'Payment Issue' }
  ];

  form = {
    type: '' as ReclamationType,
    description: '',
    title: '',
    bookingId: '',
    attachments: [] as File[]
  };

  isSubmitting = false;
  maxDescriptionLength = 500;
  submissionMessage = '';
  submissionError = '';

  // ✅ IA
  isAnalyzing = false;
  aiResult: any = null;
  imagePreview: string | null = null;

  constructor(private complaintsService: ComplaintsService) {}

  ngOnInit(): void {}

  get remainingChars(): number {
    return this.maxDescriptionLength - this.form.description.length;
  }

  // ✅ Upload + analyse IA automatique
  onFileUpload(event: any): void {
    const file = event.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      this.submissionError = 'Image too large. Maximum 5MB.';
      return;
    }

    if (!file.type.startsWith('image/')) {
      this.submissionError = 'Please upload an image file.';
      return;
    }

    this.form.attachments = [file];
    this.submissionError = '';

    // Preview
    const reader = new FileReader();
    reader.onload = (e) => {
      this.imagePreview = e.target?.result as string;
    };
    reader.readAsDataURL(file);

    // ✅ Analyse IA
    this.analyzeWithAI(file);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer?.files?.length) {
      const file = event.dataTransfer.files[0];
      // Simuler un event pour réutiliser onFileUpload
      this.processFile(file);
    }
  }

  private processFile(file: File): void {
    if (!file.type.startsWith('image/')) return;
    this.form.attachments = [file];

    const reader = new FileReader();
    reader.onload = (e) => {
      this.imagePreview = e.target?.result as string;
    };
    reader.readAsDataURL(file);

    this.analyzeWithAI(file);
  }

  // ✅ Appel vers Flask :5000
  analyzeWithAI(file: File): void {
    this.isAnalyzing = true;
    this.aiResult = null;

    this.complaintsService.analyzeImage(file).subscribe({
      next: (result) => {
        this.aiResult = result;
        this.isAnalyzing = false;

        // ✅ Pré-remplir le formulaire
        if (result.reclamation) {
          this.form.type        = result.reclamation.type as ReclamationType;
          this.form.title       = result.reclamation.title;
          this.form.description = result.reclamation.description;
        }
      },
      error: () => {
        // IA down → user remplit manuellement, pas d'erreur bloquante
        this.isAnalyzing = false;
      }
    });
  }

  removeImage(): void {
    this.form.attachments = [];
    this.imagePreview = null;
    this.aiResult = null;
  }

  removeAttachment(index: number): void {
    this.form.attachments.splice(index, 1);
    if (this.form.attachments.length === 0) {
      this.imagePreview = null;
      this.aiResult = null;
    }
  }

  onSubmit(): void {
    if (this.isSubmitting) return;

    this.submissionError = '';
    this.submissionMessage = '';

    if (!this.form.type || !this.form.description) {
      this.submissionError = 'Please fill in all required fields.';
      return;
    }

    if (this.form.bookingId && !this.isValidUUID(this.form.bookingId)) {
      this.submissionError = 'Invalid Booking ID format.';
      return;
    }

    this.isSubmitting = true;

    const payload: ReclamationDTO = {
      type: this.form.type,
      description: this.form.description,
      title: this.form.title || `${this.form.type.replace('_', ' ')} Complaint`,
      bookingId: this.form.bookingId || undefined,
      priority: ReclamationPriority.LOW
    };

    this.complaintsService.createReclamation(payload).subscribe({
      next: (response) => {
        this.submissionMessage = 'Complaint submitted successfully. We will respond within 24 hours.';
        this.isSubmitting = false;

        // ✅ Upload image si présente
        if (this.form.attachments.length > 0 && response.id) {
          this.uploadAttachments(response.id);
        }

        this.resetForm();
      },
      error: (error) => {
        switch (error.status) {
          case 401: this.submissionError = 'Authentication error. Please log in again.'; break;
          case 404: this.submissionError = 'Service not available. Please try again later.'; break;
          case 400: this.submissionError = 'Invalid data. Please check your input.'; break;
          case 0:   this.submissionError = 'Network error. Please check your connection.'; break;
          default:  this.submissionError = error.message ?? 'Failed to submit. Please try again.';
        }
        this.isSubmitting = false;
      }
    });
  }

  private isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  private resetForm(): void {
    this.form = {
      type: '' as ReclamationType,
      description: '',
      title: '',
      bookingId: '',
      attachments: []
    };
    this.imagePreview = null;
    this.aiResult = null;
  }

  private uploadAttachments(reclamationId: string): void {
    const imageFile = this.form.attachments.find(f =>
      f.type.startsWith('image/')
    );
    if (!imageFile) return;

    this.complaintsService.uploadImage(reclamationId, imageFile).subscribe({
      next: () => {},
      error: (err) => console.error('Image upload failed:', err)
    });
  }
}