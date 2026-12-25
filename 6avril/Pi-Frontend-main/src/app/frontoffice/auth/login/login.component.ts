import { Component, AfterViewInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, LoginCredentials, AuthResponse } from '../../../shared/services/auth.service';
import { WebAuthnService } from '../../../shared/services/webauthn.service';
import { FaceIdService } from '../../../shared/services/face-id.service';

declare var google: any;

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements AfterViewInit {
  email = '';
  password = '';
  isLoading = false;
  errorMessage = '';
  showPassword = false;

  isMfaStep = false;
  mfaCode = '';

  emailTouched = false;
  passwordTouched = false;

  // AI Face ID properties
  showAiCamera = false;
  videoStream: MediaStream | null = null;
  isAiProcessing = false;

  get emailInvalid(): boolean {
    return this.emailTouched && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email);
  }

  get passwordInvalid(): boolean {
    return this.passwordTouched && this.password.length < 8;
  }

  constructor(
    private authService: AuthService, 
    private router: Router,
    private webAuthnService: WebAuthnService,
    private faceIdService: FaceIdService
  ) {}

  ngAfterViewInit(): void {
    if (typeof google !== 'undefined') {
      google.accounts.id.initialize({
        client_id: '619356278570-78j5d2dh4sumdou8ebdd4d5ijpqv8kkh.apps.googleusercontent.com',
        callback: this.handleGoogleLogin.bind(this)
      });
      google.accounts.id.renderButton(
        document.getElementById('google-btn'),
        { theme: 'outline', size: 'large', width: '100%', text: 'continue_with' }
      );
    }
  }

  onLoginWithBiometrics(): void {
    if (this.isLoading) return;
    this.isLoading = true;
    this.errorMessage = '';

    this.webAuthnService.login().subscribe({
      next: (response: AuthResponse) => {
        this.isLoading = false;
        this.afterLoginRedirect();
      },
      error: (err: any) => {
        this.isLoading = false;
        this.errorMessage = 'Biometric authentication failed. ' + (err.message || '');
        console.error('WebAuthn Error:', err);
      }
    });
  }

  async onLoginWithAiFace(): Promise<void> {
    if (this.isLoading || !this.email) {
      if (!this.email) this.errorMessage = 'Please enter your email first to identify the face ID profile.';
      return;
    }

    if (this.showAiCamera) {
      this.stopCamera();
    } else {
      try {
        this.videoStream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'user', width: { ideal: 400 }, height: { ideal: 400 } } 
        });
        this.showAiCamera = true;
        
        setTimeout(() => {
          const video = document.getElementById('aiCameraFeed') as HTMLVideoElement;
          if (video) video.srcObject = this.videoStream;
        });
      } catch (err) {
        this.errorMessage = 'Could not access camera. Please check permissions.';
      }
    }
  }

  captureAndLogin(): void {
    const video = document.getElementById('aiCameraFeed') as HTMLVideoElement;
    if (!video || this.isAiProcessing) return;

    this.isAiProcessing = true;
    this.errorMessage = '';

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      const base64Image = canvas.toDataURL('image/jpeg');
      
      this.faceIdService.loginWithFace(this.email, base64Image).subscribe({
        next: (response: AuthResponse) => {
          this.isAiProcessing = false;
          this.stopCamera();
          this.afterLoginRedirect();
        },
        error: (err: any) => {
          this.isAiProcessing = false;
          this.errorMessage = err.error?.error || 'AI Face verification failed.';
        }
      });
    }
  }

  stopCamera(): void {
    if (this.videoStream) {
      this.videoStream.getTracks().forEach(track => track.stop());
      this.videoStream = null;
    }
    this.showAiCamera = false;
  }

  handleGoogleLogin(response: any): void {
    if (this.isLoading) return;
    this.isLoading = true;
    this.errorMessage = '';

    this.authService.googleLogin(response.credential).subscribe({
      next: (res: AuthResponse) => {
        this.isLoading = false;
        this.authService.fetchCurrentUser().subscribe({
          next: (user) => {
            if (user.role === 'ADMIN') {
              this.router.navigate(['/admin']);
            } else {
              this.router.navigate(['/home']);
            }
          },
          error: () => this.router.navigate(['/home'])
        });
      },
      error: (err: any) => {
        this.isLoading = false;
        this.errorMessage = 'Google authentication failed. Please try again.';
      }
    });
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    if (this.isLoading) return;

    this.emailTouched = true;
    this.passwordTouched = true;

    if (this.emailInvalid || this.passwordInvalid) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const credentials: LoginCredentials = {
      email: this.email,
      password: this.password
    };

    this.authService.login(credentials).subscribe({
      next: (response: AuthResponse) => {
        if (response.mfaRequired) {
          this.isMfaStep = true;
          this.isLoading = false;
          return;
        }
        this.isLoading = false;
        this.afterLoginRedirect();
      },
      error: (err: any) => {
        this.isLoading = false;
        if (err.status === 401) {
          this.errorMessage = 'Incorrect email or password.';
        } else {
          this.errorMessage = err.error?.message || err.message || 'Login failed. Please check your credentials.';
        }
      }
    });
  }

  onVerifyMfa(): void {
    if (this.isLoading || !this.mfaCode) return;
    this.isLoading = true;
    this.errorMessage = '';

    this.authService.verifyMfa(this.email, this.mfaCode).subscribe({
      next: (response: AuthResponse) => {
        this.isLoading = false;
        this.afterLoginRedirect();
      },
      error: (err: any) => {
        this.isLoading = false;
        this.errorMessage = err.error?.message || err.message || 'Invalid or expired verification code.';
      }
    });
  }

  private afterLoginRedirect(): void {
    this.authService.fetchCurrentUser().subscribe({
      next: (user) => {
        if (user.role === 'ADMIN') {
          this.router.navigate(['/admin']);
        } else {
          this.router.navigate(['/home']);
        }
      },
      error: (err: any) => {
        console.error('Failed to fetch user after login:', err);
        this.router.navigate(['/home']);
      }
    });
  }
}
