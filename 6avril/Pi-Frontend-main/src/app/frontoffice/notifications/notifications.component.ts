import { Component, OnInit } from '@angular/core';
import { NotificationService } from './services/notification.service';
import { NotificationResponse, NotificationPriority, NotificationType } from '../payment/models/payment.model';

@Component({
  selector: 'app-notifications',
  templateUrl: './notifications.component.html',
  styleUrls: ['./notifications.component.css']
})
export class NotificationsComponent implements OnInit {
  notifications: NotificationResponse[] = [];
  loading: boolean = false;
  error: string | null = null;
  unreadOnly: boolean = false;
  currentPage: number = 0;
  totalPages: number = 0;
  pageSize: number = 20;

  constructor(private notificationService: NotificationService) {}

  ngOnInit(): void {
    this.loadNotifications();
  }

  loadNotifications(): void {
    this.loading = true;
    this.error = null;

    this.notificationService.getNotifications(this.unreadOnly, this.currentPage, this.pageSize).subscribe({
      next: (response) => {
        this.notifications = response.content || [];
        this.totalPages = response.totalPages;
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load notifications:', err);
        this.error = err.message || 'Failed to load notifications.';
        this.loading = false;
      }
    });
  }

  markAsRead(notificationId: string): void {
    this.notificationService.markAsRead(notificationId).subscribe({
      next: () => {
        this.notifications = this.notifications.map(n =>
          n.id === notificationId ? { ...n, read: true } : n
        );
      },
      error: (err) => console.error('Failed to mark as read:', err)
    });
  }

  deleteNotification(notificationId: string): void {
    if (!confirm('Delete this notification?')) return;

    this.notificationService.deleteNotification(notificationId).subscribe({
      next: () => {
        this.notifications = this.notifications.filter(n => n.id !== notificationId);
      },
      error: (err) => console.error('Failed to delete notification:', err)
    });
  }

  toggleFilter(): void {
    this.unreadOnly = !this.unreadOnly;
    this.currentPage = 0;
    this.loadNotifications();
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages - 1) {
      this.currentPage++;
      this.loadNotifications();
    }
  }

  prevPage(): void {
    if (this.currentPage > 0) {
      this.currentPage--;
      this.loadNotifications();
    }
  }

  getPriorityClass(priority: NotificationPriority): string {
    return `priority-${priority.toLowerCase()}`;
  }

  getTypeClass(type: NotificationType): string {
    return `type-${type.toLowerCase()}`;
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}
