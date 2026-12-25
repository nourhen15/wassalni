import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { NotificationResponse, NotificationPriority, NotificationType } from '../../payment/models/payment.model';
import { Client, IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { Subject } from 'rxjs';

export interface SendNotificationRequest {
  userId?: string;
  targetAllUsers: boolean;
  title: string;
  message: string;
  type: NotificationType;
  priority?: NotificationPriority;
  actionUrl?: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {

  private readonly API_BASE = environment.apiBaseUrl;
  private unreadCountSubject = new BehaviorSubject<number>(0);
  private newNotificationSubject = new Subject<NotificationResponse>();
  
  private stompClient: Client | null = null;
  private currentUserId: string | null = null;

  constructor(private http: HttpClient) {}

  // ── WebSocket Logic ──────────────────────────────────────────

  /**
   * Connect to WebSocket and subscribe to user notifications
   */
  connect(userId: string): void {
    if (this.stompClient && this.stompClient.active && this.currentUserId === userId) {
      return;
    }

    this.currentUserId = userId;
    
    // Use SockJS for fallback support
    const socket = new SockJS(`${this.API_BASE}/api/v1/notifications/ws`);
    
    this.stompClient = new Client({
      webSocketFactory: () => socket,
      debug: (str) => console.log('STOMP: ' + str),
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000
    });

    this.stompClient.onConnect = (frame) => {
      console.log('Connected to STOMP');
      this.subscribeToUserNotifications(userId);
    };

    this.stompClient.onStompError = (frame) => {
      console.error('STOMP error', frame);
    };

    this.stompClient.activate();
  }

  /**
   * Disconnect from WebSocket
   */
  disconnect(): void {
    if (this.stompClient) {
      this.stompClient.deactivate();
      this.stompClient = null;
    }
  }

  /**
   * Subscribe to user-specific topic
   */
  private subscribeToUserNotifications(userId: string): void {
    if (!this.stompClient) return;

    const topic = `/topic/notifications/${userId}`;
    this.stompClient.subscribe(topic, (message: IMessage) => {
      if (message.body) {
        const payload = JSON.parse(message.body);
        
        // Map backend field 'notificationId' to frontend 'id' for compatibility
        const notification: NotificationResponse = {
          ...payload,
          id: payload.notificationId || payload.id,
          createdAt: payload.createdAt || new Date().toISOString(),
          read: false
        };
        
        console.log('Received real-time notification:', notification);
        
        // Broadcast arrival
        this.newNotificationSubject.next(notification);
        
        // Update count
        this.getUnreadCount().subscribe(count => this.unreadCountSubject.next(count));
      }
    });
    
    console.log(`Subscribed to ${topic}`);
  }

  /**
   * Get observable for new real-time notifications
   */
  getNewNotificationObservable(): Observable<NotificationResponse> {
    return this.newNotificationSubject.asObservable();
  }

  // ── User Methods ────────────────────────────────────────────

  /**
   * Get user's notifications
   */
  getNotifications(unreadOnly: boolean = false, page: number = 0, size: number = 20): Observable<any> {
    const params = new URLSearchParams();
    params.set('unread', unreadOnly.toString());
    params.set('page', page.toString());
    params.set('size', size.toString());
    return this.http.get<any>(`${this.API_BASE}/api/v1/notifications?${params.toString()}`);
  }

  /**
   * Get unread count
   */
  getUnreadCount(): Observable<number> {
    return this.http.get<number>(`${this.API_BASE}/api/v1/notifications/count/unread`);
  }

  /**
   * Get unread count as observable
   */
  getUnreadCountObservable(): Observable<number> {
    return this.unreadCountSubject.asObservable();
  }

  /**
   * Mark notification as read
   */
  markAsRead(notificationId: string): Observable<void> {
    return this.http.put<void>(`${this.API_BASE}/api/v1/notifications/${notificationId}/read`, {});
  }

  /**
   * Mark all as read
   */
  markAllAsRead(): Observable<number> {
    return this.http.put<number>(`${this.API_BASE}/api/v1/notifications/read/all`, {});
  }

  /**
   * Delete notification
   */
  deleteNotification(notificationId: string): Observable<void> {
    return this.http.delete<void>(`${this.API_BASE}/api/v1/notifications/${notificationId}`);
  }

  // ── Admin Methods ───────────────────────────────────────────

  /**
   * Admin: Send notification to user(s)
   */
  sendAdminNotification(request: SendNotificationRequest): Observable<void> {
    return this.http.post<void>(`${this.API_BASE}/api/v1/notifications/admin/send`, request);
  }
}
