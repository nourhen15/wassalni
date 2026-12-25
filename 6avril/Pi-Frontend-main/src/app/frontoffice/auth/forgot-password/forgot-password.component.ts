import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../shared/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.css']
})
export class ForgotPasswordComponent {
  email = '';
  code = '';
  newPassword = '';
  confirmPassword = '';
  
  step = 1; // 1: Email, 2: Code & New Password
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  showPassword = false;

  constructor(private authService: AuthService, private router: Router) {}

  onSendCode(): void {
    if (!this.email) return;
    this.isLoading = true;
    this.errorMessage = '';
    
    this.authService.forgotPassword(this.email).subscribe({
      next: () => {
        this.isLoading = false;
        this.step = 2;
        this.successMessage = 'A verification code has been sent to your email.';
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = err.message || 'Failed to send verification code.';
      }
    });
  }

  onResetPassword(): void {
    if (this.newPassword !== this.confirmPassword) {
      this.errorMessage = 'Passwords do not match.';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const data = {
      email: this.email,
      code: this.code,
      newPassword: this.newPassword
    };

    this.authService.resetPassword(data).subscribe({
      next: () => {
        this.isLoading = false;
        this.successMessage = 'Password successfully reset! Redirecting to login...';
        setTimeout(() => this.router.navigate(['/login']), 3000);
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = err.message || 'Failed to reset password. Please check the code.';
      }
    });
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }
}
