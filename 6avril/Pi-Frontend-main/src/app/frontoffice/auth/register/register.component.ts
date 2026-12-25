import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, RegisterData, AuthResponse } from '../../../shared/services/auth.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {
  username = '';
  email = '';
  password = '';
  phone = '';
  isLoading = false;
  errorMessage = '';
  selectedFile: File | null = null;
  imagePreview: string | null = null;
  showPhotoOptions = false;
  showCamera = false;
  videoStream: MediaStream | null = null;
  showPassword = false;

  countries = [
    { name: 'Tunisia', flag: '🇹🇳', dialCode: '+216', example: '55 123 456' },
    { name: 'France', flag: '🇫🇷', dialCode: '+33', example: '6 12 34 56 78' },
    { name: 'Algeria', flag: '🇩🇿', dialCode: '+213', example: '5 12 34 56 78' },
    { name: 'Morocco', flag: '🇲🇦', dialCode: '+212', example: '6 12 34 56 78' },
    { name: 'Libya', flag: '🇱🇾', dialCode: '+218', example: '91 123 4567' },
    { name: 'Canada', flag: '🇨🇦', dialCode: '+1', example: '613 555 0123' },
    { name: 'USA', flag: '🇺🇸', dialCode: '+1', example: '202 555 0123' }
  ];
  selectedCountry = this.countries[0];
  showCountryDropdown = false;

  emailTouched = false;
  usernameTouched = false;
  passwordTouched = false;

  get emailInvalid(): boolean {
    return this.emailTouched && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email);
  }

  get usernameInvalid(): boolean {
    return this.usernameTouched && this.username.length < 4;
  }

  get passwordInvalid(): boolean {
    if (!this.passwordTouched) return false;
    const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return !regex.test(this.password);
  }

  constructor(private authService: AuthService, private router: Router) {}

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
        
        setTimeout(() => {
          const video = document.getElementById('cameraFeed') as HTMLVideoElement;
          if (video) video.srcObject = this.videoStream;
        });
      } catch (err) {
        this.errorMessage = 'Could not access camera.';
        console.error(err);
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
      const w = video.videoWidth;
      const h = video.videoHeight;
      canvas.width = w;
      canvas.height = h;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, w, h);
        ctx.save();
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, w, h);
        ctx.restore();
        
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        
        fetch(dataUrl)
          .then(res => res.blob())
          .then(blob => {
            const file = new File([blob], `photo_${Date.now()}.jpg`, { type: 'image/jpeg' });
            this.handleFile(file);
            this.stopCamera();
            this.showPhotoOptions = false;
          })
          .catch(err => {
            console.error('Capture processing error:', err);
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

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  toggleCountryDropdown(): void {
    this.showCountryDropdown = !this.showCountryDropdown;
  }

  selectCountry(country: any): void {
    this.selectedCountry = country;
    this.showCountryDropdown = false;
  }

  onSubmit(): void {
    if (this.isLoading) return;

    this.emailTouched = true;
    this.usernameTouched = true;
    this.passwordTouched = true;

    if (this.emailInvalid || this.usernameInvalid || this.passwordInvalid) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const data: RegisterData = {
      username: this.username,
      email: this.email,
      password: this.password,
      phone: this.phone ? `${this.selectedCountry.dialCode}${this.phone.replace(/\s+/g, '')}` : undefined
    };

    this.authService.register(data, this.selectedFile || undefined).subscribe({
  next: (response: AuthResponse) => {
    this.isLoading = false;
    if (response.role === 'ADMIN') {
      this.router.navigate(['/admin']);
    } else {
      this.router.navigate(['/home']);
    }
  },
  error: (err: any) => {
  this.isLoading = false;
  this.errorMessage = err.error?.message 
    || err.message 
    || 'Registration failed. Please try again.';
}
});
  }
}
