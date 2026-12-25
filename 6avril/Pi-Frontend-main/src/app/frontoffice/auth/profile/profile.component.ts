import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, User } from '../../../shared/services/auth.service';
import { WebAuthnService } from '../../../shared/services/webauthn.service';
import { FaceIdService } from '../../../shared/services/face-id.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {

  user: User | null = null;
  isEditing = false;
  showDeleteConfirm = false;
  isLoading = false;
  successMessage = '';
  errorMessage = '';
  selectedFile: File | null = null;
  imagePreview: string | null = null;
  showPhotoOptions = false;
  showCamera = false;
  videoStream: MediaStream | null = null;
  isAiProcessing = false;
  isAiFaceIdEnabled = false;

  editForm = {
    username: '',
    phone: ''
  };

  constructor(
    private authService: AuthService,
    private router: Router,
    private webAuthnService: WebAuthnService,
    private faceIdService: FaceIdService
  ) {}

  ngOnInit(): void {
    this.authService.currentUser$.subscribe(user => {
      this.user = user;
      if (user) {
        this.editForm.username = user.username || '';
        this.editForm.phone = user.phone || '';
        // @ts-ignore - access custom field
        this.isAiFaceIdEnabled = !!user.faceIdPath;
      }
    });
  }

  startEdit(): void {
    this.isEditing = true;
    this.successMessage = '';
    this.errorMessage = '';
  }

  cancelEdit(): void {
    this.isEditing = false;
    this.selectedFile = null;
    this.imagePreview = null;
    if (this.user) {
      this.editForm.username = this.user.username || '';
      this.editForm.phone = this.user.phone || '';
    }
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.handleFile(file);
    }
    this.showPhotoOptions = false;
  }

  private handleFile(file: File): void {
    this.selectedFile = file;
    const reader = new FileReader();
    reader.onload = () => {
      this.imagePreview = reader.result as string;
    };
    reader.readAsDataURL(file);
    if (!this.isEditing) {
      this.isEditing = true;
    }
  }

  openPhotoOptions(): void {
    this.showPhotoOptions = true;
  }

  closePhotoOptions(): void {
    this.showPhotoOptions = false;
    this.stopCamera();
  }

  triggerFileInput(): void {
    const fileInput = document.getElementById('fileInput') as HTMLInputElement;
    if (fileInput) fileInput.click();
  }

  async toggleCamera(): Promise<void> {
    if (this.showCamera) {
      this.stopCamera();
    } else {
      try {
        this.videoStream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'user', width: { ideal: 400 }, height: { ideal: 400 } } 
        });
        this.showCamera = true;
        
        // Wait for next tick to ensure video element is rendered
        setTimeout(() => {
          const video = document.getElementById('cameraFeed') as HTMLVideoElement;
          if (video) video.srcObject = this.videoStream;
        });
      } catch (err) {
        this.errorMessage = 'Could not access camera. Please check permissions.';
        console.error('Camera access error:', err);
      }
    }
  }

  capturePhoto(): void {
    const video = document.getElementById('cameraFeed') as HTMLVideoElement;
    if (!video || video.readyState < 2 || video.videoWidth === 0) {
      this.errorMessage = 'Camera not ready. Please wait a moment until you see the feed.';
      return;
    }

    try {
      const canvas = document.createElement('canvas');
      // Use the actual video dimensions for the capture
      const w = video.videoWidth;
      const h = video.videoHeight;
      canvas.width = w;
      canvas.height = h;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Clear and prepare for mirrored draw
        ctx.clearRect(0, 0, w, h);
        ctx.save();
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, w, h);
        ctx.restore();
        
        // Use a slight quality adjustment for JPEG
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        
        // Convert dataURL to File for consistent handling
        fetch(dataUrl)
          .then(res => res.blob())
          .then(blob => {
            const file = new File([blob], `photo_${Date.now()}.jpg`, { type: 'image/jpeg' });
            this.handleFile(file);
            this.stopCamera();
            this.showPhotoOptions = false;
          })
          .catch(err => {
            console.error('Blob conversion error:', err);
            this.errorMessage = 'Failed to process capture.';
          });
      }
    } catch (err) {
      console.error('Capture error:', err);
      this.errorMessage = 'Error capturing photo.';
    }
  }

  stopCamera(): void {
    if (this.videoStream) {
      this.videoStream.getTracks().forEach(track => track.stop());
      this.videoStream = null;
    }
    this.showCamera = false;
  }

  getProfilePicUrl(): string {
    if (this.imagePreview) return this.imagePreview;
    if (this.user?.profilePic) {
      return `${environment.apiBaseUrl}${this.user.profilePic}`;
    }
    return 'assets/images/avatar.jpg';
  }

  saveChanges(): void {
    if (!this.user) return;
    this.isLoading = true;
    this.errorMessage = '';

    const updateData = {
      username: this.editForm.username,
      phone: this.editForm.phone
    };

    this.authService.updateUser(this.user.id, updateData, this.selectedFile || undefined).subscribe({
      next: () => {
        this.isLoading = false;
        this.isEditing = false;
        this.selectedFile = null;
        this.imagePreview = null;
        this.successMessage = 'Profile updated successfully!';
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (err: any) => {
        this.isLoading = false;
        this.errorMessage = err.message || 'Update failed. Please try again.';
      }
    });
  }

  removeProfilePic(): void {
    if (!this.user || !this.user.profilePic) return;
    if (confirm('Are you sure you want to remove your profile picture?')) {
      this.isLoading = true;
      this.authService.deleteProfilePic(this.user.id).subscribe({
        next: () => {
          this.isLoading = false;
          this.successMessage = 'Profile picture removed!';
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (err: any) => {
          this.isLoading = false;
          this.errorMessage = err.message || 'Failed to remove profile picture.';
        }
      });
    }
  }

  confirmDelete(): void {
    this.showDeleteConfirm = true;
  }

  cancelDelete(): void {
    this.showDeleteConfirm = false;
  }

  deleteAccount(): void {
    if (!this.user) return;
    this.isLoading = true;

    this.authService.deleteUser(this.user.id).subscribe({
      next: () => {
        this.authService.logout();
        this.router.navigate(['/home']);
      },
      error: (err: any) => {
        this.isLoading = false;
        this.errorMessage = err.message || 'Delete failed. Please try again.';
        this.showDeleteConfirm = false;
      }
    });
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/home']);
  }

  registerBiometrics(): void {
    if (this.isLoading) return;
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.webAuthnService.register().subscribe({
      next: () => {
        this.isLoading = false;
        this.successMessage = 'Biometrics registered successfully!';
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (err: any) => {
        this.isLoading = false;
        this.errorMessage = err.message || 'Biometric registration failed.';
        console.error('WebAuthn Error:', err);
      }
    });
  }

  registerAiFace(): void {
    if (this.isLoading) return;
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    // Capture current frame and send for registration
    const video = document.getElementById('cameraFeed') as HTMLVideoElement;
    if (!video || !this.showCamera) {
      this.isLoading = false;
      this.errorMessage = 'Please open the camera first to enroll your face.';
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      const base64Image = canvas.toDataURL('image/jpeg');
      
      this.faceIdService.registerFace(base64Image).subscribe({
        next: () => {
          this.isLoading = false;
          this.isAiFaceIdEnabled = true;
          this.successMessage = 'AI Face ID registered successfully!';
          this.closePhotoOptions();
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (err: any) => {
          this.isLoading = false;
          this.errorMessage = err.message || 'AI Face registration failed.';
        }
      });
    }
  }
}