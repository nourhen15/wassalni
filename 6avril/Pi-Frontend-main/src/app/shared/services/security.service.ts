import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface SecurityAlert {
  id: string;
  userEmail: string;
  username: string;
  anomalyType: string;
  details: string;
  riskScore: number;
  timestamp: string;
  isRead: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class SecurityService {
  private apiUrl = `${environment.apiBaseUrl}/api/v1/admin/security`;

  constructor(private http: HttpClient) {}

  getAlerts(unreadOnly = false): Observable<SecurityAlert[]> {
    return this.http.get<SecurityAlert[]>(`${this.apiUrl}/alerts?unreadOnly=${unreadOnly}`);
  }

  markAsRead(id: string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/alerts/${id}/read`, {});
  }

  getUnreadCount(): Observable<{ unreadCount: number }> {
    return this.http.get<{ unreadCount: number }>(`${this.apiUrl}/alerts/count`);
  }
}
