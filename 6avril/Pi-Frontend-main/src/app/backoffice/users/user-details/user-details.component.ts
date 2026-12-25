import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService, User, UserSession } from '../../../shared/services/auth.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-user-details',
  templateUrl: './user-details.component.html',
  styleUrls: ['./user-details.component.css']
})
export class UserDetailsComponent implements OnInit {
  user: User | null = null;
  sessions: UserSession[] = [];
  isLoading = true;
  errorMessage = '';
  successMessage = '';

  activeTab: 'profile' | 'sessions' = 'profile';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    const userId = this.route.snapshot.paramMap.get('id');
    if (userId) {
      this.loadUserDetails(userId);
    } else {
      this.errorMessage = 'User ID not found';
      this.isLoading = false;
    }
  }

  loadUserDetails(userId: string): void {
    this.isLoading = true;
    this.authService.getUserById(userId).subscribe({
      next: (user) => {
        this.user = user;
        this.loadUserSessions(userId);
      },
      error: (err) => {
        this.errorMessage = 'Failed to load user details';
        this.isLoading = false;
      }
    });
  }

  loadUserSessions(userId: string): void {
    this.authService.getUserSessionsAdmin(userId).subscribe({
      next: (sessions) => {
        this.sessions = sessions;
        this.isLoading = false;
      },
      error: (err) => {
        this.errorMessage = 'Failed to load sessions';
        this.isLoading = false;
      }
    });
  }

  toggleUserStatus(): void {
    if (!this.user) return;
    
    this.isLoading = true;
    this.authService.toggleUserStatus(this.user.id).subscribe({
      next: (updatedUser) => {
        this.user = updatedUser;
        this.successMessage = `User access ${this.user.enabled ? 'restored' : 'blocked'} successfully`;
        this.isLoading = false;
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (err) => {
        this.errorMessage = 'Failed to update user status';
        this.isLoading = false;
      }
    });
  }

  revokeSession(session: UserSession): void {
    if (!confirm('Are you sure you want to log this user out of this session?')) return;
    
    this.isLoading = true;
    this.authService.revokeSession(session.id).subscribe({
      next: () => {
        this.sessions = this.sessions.filter(s => s.id !== session.id);
        this.successMessage = 'Session revoked successfully';
        this.isLoading = false;
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (err) => {
        this.errorMessage = 'Failed to revoke session';
        this.isLoading = false;
      }
    });
  }

  getProfilePicUrl(profilePic: string | undefined): string {
    if (profilePic) {
      return `${environment.apiBaseUrl}${profilePic}`;
    }
    return 'assets/images/default-avatar.png';
  }

  getDeviceIcon(device: string): string {
    const dev = device.toLowerCase();
    if (dev.includes('iphone') || dev.includes('android') || dev.includes('mobile')) return 'bi bi-phone';
    if (dev.includes('mac') || dev.includes('windows') || dev.includes('linux')) return 'bi bi-laptop';
    return 'bi bi-pc-display';
  }

  goBack(): void {
    this.router.navigate(['/admin/users']);
  }
}
