import { Component, OnInit } from '@angular/core';
import { AuthService, User } from '../../shared/services/auth.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-users',
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.css']
})
export class UsersComponent implements OnInit {
  users: User[] = [];
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  constructor(private authService: AuthService) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading = true;
    this.authService.getUsers().subscribe({
      next: (users) => {
        // Filter out admin users from the management list
        this.users = users.filter(user => user.role !== 'ADMIN');
        this.isLoading = false;
      },
      error: (err) => {
        this.errorMessage = 'Failed to load users.';
        this.isLoading = false;
      }
    });
  }

  toggleBlock(user: User): void {
    const action = user.enabled ? 'block' : 'unblock';
    if (confirm(`Are you sure you want to ${action} ${user.username}?`)) {
      this.isLoading = true;
      this.authService.toggleUserStatus(user.id).subscribe({
        next: (updatedUser) => {
          // Update the user in the list
          const index = this.users.findIndex(u => u.id === updatedUser.id);
          if (index !== -1) {
            this.users[index] = updatedUser;
          }
          this.successMessage = `User ${updatedUser.username} has been ${updatedUser.enabled ? 'unblocked' : 'blocked'}.`;
          this.isLoading = false;
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (err) => {
          this.errorMessage = `Failed to ${action} user.`;
          this.isLoading = false;
          setTimeout(() => this.errorMessage = '', 3000);
        }
      });
    }
  }

  getProfilePicUrl(path?: string): string {
    if (path) {
      return `${environment.apiBaseUrl}${path}`;
    }
    return 'assets/images/avatar.jpg';
  }
}