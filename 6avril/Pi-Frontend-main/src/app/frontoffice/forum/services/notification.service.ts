import { Injectable, NgZone } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject, interval, Subscription } from 'rxjs';
import { switchMap, takeUntil } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';

export interface Notification {
  id: string;
  recipientId: string;
  senderId: string;
  senderUsername: string;
  type: string; // COMMENT, REACTION, REPLY, REPORT_RESOLVED
  postId: string;
  postTitle: string;
  message: string;
  read: boolean;
  createdAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {

  private apiUrl = `${environment.apiBaseUrl}/api/forum/notifications`;
  private pollingSubscription: Subscription | null = null;
  private destroy$ = new Subject<void>();

  // Observable streams for components
  public unreadCount = 0;
  public notifications: Notification[] = [];
  public onNewNotification = new Subject<Notification>();

  constructor(private http: HttpClient, private ngZone: NgZone) {}

  /**
   * Start polling for notifications every 30 seconds.
   */
  startPolling(): void {
    if (this.pollingSubscription) return; // Already polling

    // Initial fetch
    this.fetchNotifications();
    this.fetchUnreadCount();

    // Then poll every 30s
    this.pollingSubscription = interval(30000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.fetchUnreadCount();
        this.fetchNotifications();
      });
  }

  /**
   * Stop polling.
   */
  stopPolling(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.destroy$ = new Subject<void>();
    if (this.pollingSubscription) {
      this.pollingSubscription.unsubscribe();
      this.pollingSubscription = null;
    }
  }

  /**
   * Fetch latest notifications.
   */
  fetchNotifications(): void {
    this.http.get<Notification[]>(this.apiUrl).subscribe({
      next: (data) => {
        const previousIds = new Set(this.notifications.map(n => n.id));
        this.notifications = data;
        // Detect new notifications
        data.filter(n => !n.read && !previousIds.has(n.id)).forEach(n => {
          this.onNewNotification.next(n);
        });
      },
      error: () => {} // Silently fail
    });
  }

  /**
   * Fetch unread count.
   */
  fetchUnreadCount(): void {
    this.http.get<{ count: number }>(`${this.apiUrl}/count`).subscribe({
      next: (data) => {
        this.unreadCount = data.count;
      },
      error: () => {}
    });
  }

  /**
   * Mark a single notification as read.
   */
  markAsRead(id: string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}/read`, {});
  }

  /**
   * Mark all notifications as read.
   */
  markAllAsRead(): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/read-all`, {});
  }

  /**
   * Get notification icon based on type.
   */
  getNotificationIcon(type: string): string {
    switch (type) {
      case 'COMMENT': return '💬';
      case 'REACTION': return '❤️';
      case 'REPLY': return '↩️';
      case 'REPORT_RESOLVED': return '✅';
      default: return '🔔';
    }
  }

  /**
   * Get time ago string.
   */
  getTimeAgo(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (seconds < 60) return 'à l\'instant';
    if (seconds < 3600) return `il y a ${Math.floor(seconds / 60)}min`;
    if (seconds < 86400) return `il y a ${Math.floor(seconds / 3600)}h`;
    if (seconds < 604800) return `il y a ${Math.floor(seconds / 86400)}j`;
    return date.toLocaleDateString('fr-FR');
  }
}
