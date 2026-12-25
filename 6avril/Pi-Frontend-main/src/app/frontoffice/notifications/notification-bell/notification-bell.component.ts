import { Component, OnInit, OnDestroy, Input } from '@angular/core';
import { Router } from '@angular/router';
import { NotificationService } from '../services/notification.service';
import { NotificationResponse, NotificationPriority, NotificationType } from '../../payment/models/payment.model';

@Component({
  selector: 'app-notification-bell',
  templateUrl: './notification-bell.component.html',
  styleUrls: ['./notification-bell.component.css']
})
export class NotificationBellComponent implements OnInit, OnDestroy {
  @Input() userId!: string;

  showDropdown: boolean = false;
  unreadCount: number = 0;
  recentNotifications: NotificationResponse[] = [];
  private notificationSound = new Audio('assets/sounds/mixkit-positive-notification-951.wav');

  constructor(
    private notificationService: NotificationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadUnreadCount();
    this.loadRecentNotifications();

    // ── WebSocket Real-Time Logic ────────────────────────────
    if (this.userId) {
      this.notificationService.connect(this.userId);
      this.setupRealTimeSubscription();
    }
  }

  ngOnDestroy(): void {
    this.notificationService.disconnect();
  }

  private setupRealTimeSubscription(): void {
    this.notificationService.getNewNotificationObservable().subscribe({
      next: (notification) => {
        console.log('Real-time notification received in component:', notification);
        
        // Add to recent list (at the top)
        this.recentNotifications = [notification, ...this.recentNotifications.slice(0, 4)];
        
        // Update unread count automatically handled by service if needed,
        // but we increment here for immediate UI feedback if unreadCount load isn't finished
        this.unreadCount++;
        
        // Play notification sound
        this.playNotificationSound();
      }
    });
  }

  private playNotificationSound(): void {
    this.notificationSound.play().catch(e => console.error('Error playing sound:', e));
  }

  toggleDropdown(): void {
    this.showDropdown = !this.showDropdown;
    if (this.showDropdown) {
      this.loadRecentNotifications();
    }
  }

  private loadUnreadCount(): void {
    this.notificationService.getUnreadCount().subscribe({
      next: (count) => this.unreadCount = count,
      error: (err) => console.error('Failed to load unread count:', err)
    });
  }

  private loadRecentNotifications(): void {
    this.notificationService.getNotifications(false, 0, 5).subscribe({
      next: (response) => {
        // Response is a Page object with content array
        this.recentNotifications = response.content || [];
      },
      error: (err) => console.error('Failed to load recent notifications:', err)
    });
  }

  markAllAsRead(): void {
    this.notificationService.markAllAsRead().subscribe({
      next: () => {
        this.unreadCount = 0;
        this.loadRecentNotifications();
      },
      error: (err) => console.error('Failed to mark all as read:', err)
    });
  }

  openNotification(notification: NotificationResponse): void {
    if (!notification.read) {
      this.notificationService.markAsRead(notification.id).subscribe({
        next: () => {
          this.unreadCount = Math.max(0, this.unreadCount - 1);
        }
      });
    }

    if (notification.actionUrl) {
      this.router.navigateByUrl(notification.actionUrl);
    }

    this.showDropdown = false;
  }

  getPriorityClass(priority: NotificationPriority): string {
    return `priority-${priority.toLowerCase()}`;
  }

  getTypeClass(type: NotificationType): string {
    return `type-${type.toLowerCase()}`;
  }

  formatTimeAgo(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  }
}
