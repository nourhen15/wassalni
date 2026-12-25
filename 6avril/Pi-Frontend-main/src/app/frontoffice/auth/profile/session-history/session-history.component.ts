import { Component, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService, UserSession } from '../../../../shared/services/auth.service';
import { ConfigService, AppSetting } from '../../../../shared/services/config.service';

@Component({
  selector: 'app-session-history',
  templateUrl: './session-history.component.html',
  styleUrls: ['./session-history.component.css']
})
export class SessionHistoryComponent implements OnInit {
  sessions: UserSession[] = [];
  currentJti: string | null = null;
  isLoading = true;
  errorMessage = '';
  settings$: Observable<AppSetting | null>;

  constructor(
    private authService: AuthService,
    private configService: ConfigService
  ) {
    this.settings$ = this.configService.settings$;
  }

  ngOnInit(): void {
    this.loadSessions();
    this.loadCurrentJti();
  }

  loadSessions(): void {
    this.authService.getSessions().subscribe({
      next: (sessions: UserSession[]) => {
        this.sessions = sessions;
        this.isLoading = false;
      },
      error: (err: any) => {
        this.errorMessage = 'Failed to load session history.';
        this.isLoading = false;
      }
    });
  }

  loadCurrentJti(): void {
    this.authService.getCurrentSessionJti().subscribe({
      next: (jti: string) => this.currentJti = jti,
      error: () => this.currentJti = null
    });
  }

  revokeSession(session: UserSession): void {
    if (confirm(`Are you sure you want to terminate the session from ${session.browser} on ${session.device}?`)) {
      this.authService.revokeSession(session.id).subscribe({
        next: () => {
          session.active = false;
        },
        error: (err: any) => alert('Failed to revoke session: ' + err.message)
      });
    }
  }

  isCurrentDevice(session: UserSession): boolean {
    return session.tokenJti === this.currentJti;
  }

  getBrowserIcon(browser: string): string {
    browser = browser.toLowerCase();
    if (browser.includes('chrome')) return 'bi bi-browser-chrome';
    if (browser.includes('firefox')) return 'bi bi-browser-firefox';
    if (browser.includes('safari')) return 'bi bi-browser-safari';
    if (browser.includes('edge')) return 'bi bi-browser-edge';
    return 'bi bi-globe';
  }

  getDeviceIcon(device: string): string {
    device = device.toLowerCase();
    if (device === 'mobile') return 'bi bi-phone';
    if (device === 'tablet') return 'bi bi-tablet';
    return 'bi bi-pc-display';
  }
}
