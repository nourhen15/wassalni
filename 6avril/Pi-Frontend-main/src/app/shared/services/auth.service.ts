import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { jwtDecode } from 'jwt-decode';



export interface User {
  id: string;
  username: string;
  email: string;
  phone?: string;
  role: string;
  profilePic?: string;
  enabled:boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface UserSession {
  id: string;
  ipAddress: string;
  browser: string;
  device: string;
  location: string;
  loginAt: string;
  active: boolean;
  tokenJti: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  phone?: string;
  profilePic?: string;
}

export interface AuthResponse {
  token: string;
  type: string;
  expiresIn: number;
  userId: string;
  email: string;
  role: string;
  profilePic?: string;
  enabled?: boolean;
  username: string;
  mfaRequired?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly TOKEN_KEY = 'auth_token';
  private readonly USER_KEY = 'user_data';

  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {
    this.initializeAuth();
  }

  /**
   * Initialize auth state from localStorage on app startup
   */
  private initializeAuth(): void {
    const token = localStorage.getItem(this.TOKEN_KEY);
    const userStr = localStorage.getItem(this.USER_KEY);

    if (token && userStr) {
      try {
        const user = JSON.parse(userStr) as User;
        // Optional: verify token still valid
        if (this.isTokenValid(token)) {
          this.currentUserSubject.next(user);
        } else {
          this.logout();
        }
      } catch (e) {
        this.logout();
      }
    }
  }

  /**
   * Register a new user
   */
  register(data: RegisterData, file?: File): Observable<AuthResponse> {
    const formData = new FormData();
    formData.append('user', new Blob([JSON.stringify(data)], { type: 'application/json' }));
    if (file) {
      formData.append('file', file);
    }

    return this.http.post<AuthResponse>(`${environment.apiBaseUrl}/api/v1/auth/register`, formData).pipe(
      map(response => {
        this.storeAuthData(response);
        return response;
      }),
      catchError(this.handleError)
    );
  }

  /**
   * Login user
   */
  login(credentials: LoginCredentials): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiBaseUrl}/api/v1/auth/login`, credentials).pipe(
      map(response => {
        if (!response.mfaRequired) {
          this.storeAuthData(response);
        }
        return response;
      }),
      catchError(this.handleError)
    );
  }

  /**
   * Login with Google
   */
  googleLogin(idToken: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiBaseUrl}/api/v1/auth/google`, { idToken }).pipe(
      map(response => {
        this.storeAuthData(response);
        return response;
      }),
      catchError(this.handleError)
    );
  }

  /**
   * Logout - clear auth state
   */
  logout(): void {
    const token = localStorage.getItem(this.TOKEN_KEY);
    if (token) {
      // Notify backend of logout to track 15-min gap
      this.http.post(`${environment.apiBaseUrl}/api/v1/auth/logout`, {}, {
        headers: { 'Authorization': `Bearer ${token}` }
      }).subscribe({
        error: (err) => console.error('Backend logout failed', err)
      });
    }

    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUserSubject.next(null);
  }

  /**
   * Verify MFA Code
   */
  verifyMfa(email: string, code: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiBaseUrl}/api/v1/auth/verify-mfa`, { email, code }).pipe(
      map(response => {
        this.storeAuthData(response);
        return response;
      }),
      catchError(this.handleError)
    );
  }

  /**
   * Initiate Forgot Password
   */
  forgotPassword(email: string): Observable<void> {
    return this.http.post<void>(`${environment.apiBaseUrl}/api/v1/auth/forgot-password`, { email }).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Reset Password with Code
   */
  resetPassword(data: any): Observable<void> {
    return this.http.post<void>(`${environment.apiBaseUrl}/api/v1/auth/reset-password`, data).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Session Management
   */
  getSessions(): Observable<UserSession[]> {
    return this.http.get<UserSession[]>(`${environment.apiBaseUrl}/api/v1/auth/sessions`).pipe(
      catchError(this.handleError)
    );
  }

  revokeSession(id: string): Observable<void> {
    return this.http.delete<void>(`${environment.apiBaseUrl}/api/v1/auth/sessions/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  getCurrentSessionJti(): Observable<string> {
    return this.http.get(`${environment.apiBaseUrl}/api/v1/auth/sessions/current/jti`, { responseType: 'text' }).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    const token = localStorage.getItem(this.TOKEN_KEY);
    return token !== null && this.isTokenValid(token);
  }

  /**
   * Get current user from BehaviorSubject
   */
  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  /**
   * Get current user ID
   */
  getCurrentUserId(): string | null {
    const user = this.currentUserSubject.value;
    return user?.id ?? null;
  }

  /**
   * Get current user role
   */
  getCurrentUserRole(): string | null {
    const user = this.currentUserSubject.value;
    return user?.role ?? null;
  }

  /**
   * Check if current user has a specific role
   */
  hasRole(role: string): boolean {
    const userRole = this.getCurrentUserRole();
    return userRole?.toUpperCase() === role.toUpperCase();
  }

  /**
   * Check if current user is an admin
   */
  isAdmin(): boolean {
    return this.hasRole('ADMIN');
  }

  /**
   * Fetch current user profile from server (refresh user data)
   */
  fetchCurrentUser(): Observable<User> {
    return this.http.get<User>(`${environment.apiBaseUrl}/api/v1/users/me`).pipe(
      map(user => {
        this.currentUserSubject.next(user);
        localStorage.setItem(this.USER_KEY, JSON.stringify(user));
        return user;
      }),
      catchError(this.handleError)
    );
  }

  /**
   * Validate token with server
   */
  validateToken(): Observable<boolean> {
    const token = localStorage.getItem(this.TOKEN_KEY);
    if (!token) {
      return new Observable<boolean>(observer => {
        observer.next(false);
        observer.complete();
      });
    }

    return this.http.get<{valid: boolean}>(`${environment.apiBaseUrl}/api/v1/auth/validate`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }).pipe(
      map(res => res.valid),
      catchError(() => {
        this.logout();
        return new Observable<boolean>(observer => {
          observer.next(false);
          observer.complete();
        });
      })
    );
  }

  /**
   * Decode JWT token to extract claims
   */
  private decodeToken(token: string): any {
    try {
      return jwtDecode(token);
    } catch (e) {
      console.error('Failed to decode token:', e);
      return null;
    }
  }

  /**
   * Check if token is expired
   */
  isTokenExpired(token: string): boolean {
    const decoded = this.decodeToken(token);
    if (!decoded || !decoded.exp) {
      return true;
    }
    const exp = decoded.exp * 1000; // convert to milliseconds
    return Date.now() >= exp;
  }

  /**
   * Check if token is valid (exists and not expired)
   */
  private isTokenValid(token: string): boolean {
    return !!token && !this.isTokenExpired(token);
  }

  /**
   * Store token and user data in localStorage
   */
  public storeAuthData(response: AuthResponse): void {
    localStorage.setItem(this.TOKEN_KEY, response.token);
    const user: User = {
      id: response.userId,
      email: response.email,
      username: response.username,
      role: response.role,
      profilePic: response.profilePic,
      enabled: response.enabled ?? true,
      createdAt: new Date().toISOString()
    };
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  /**
   * Generic error handler
   */
  private handleError = (error: any): Observable<never> => {
    const errMsg = error.error?.message || error.message || 'Authentication failed';
    if (error.status === 401 || error.status === 403) {
      this.logout();
    }
    return throwError(() => new Error(errMsg));
  }
  updateUser(id: string, data: { username: string; phone: string }, file?: File): Observable<User> {
  const formData = new FormData();
  formData.append('user', new Blob([JSON.stringify(data)], { type: 'application/json' }));
  if (file) {
    formData.append('file', file);
  }

  return this.http.put<User>(`${environment.apiBaseUrl}/api/v1/users/${id}`, formData).pipe(
    map(user => {
      this.currentUserSubject.next(user);
      localStorage.setItem(this.USER_KEY, JSON.stringify(user));
      return user;
    }),
    catchError(this.handleError)
  );
}

deleteProfilePic(id: string): Observable<User> {
  return this.http.delete<User>(`${environment.apiBaseUrl}/api/v1/users/${id}/profile-pic`).pipe(
    map(user => {
      this.currentUserSubject.next(user);
      localStorage.setItem(this.USER_KEY, JSON.stringify(user));
      return user;
    }),
    catchError(this.handleError)
  );
}

// Admin User Management
getUsers(): Observable<User[]> {
  return this.http.get<User[]>(`${environment.apiBaseUrl}/api/v1/users`).pipe(
    catchError(this.handleError)
  );
}

toggleUserStatus(id: string): Observable<User> {
  return this.http.patch<User>(`${environment.apiBaseUrl}/api/v1/users/${id}/toggle-status`, {}).pipe(
    catchError(this.handleError)
  );
}

  deleteUser(id: string): Observable<void> {
    return this.http.delete<void>(`${environment.apiBaseUrl}/api/v1/users/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  getUserById(id: string): Observable<User> {
    return this.http.get<User>(`${environment.apiBaseUrl}/api/v1/users/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  getUserSessionsAdmin(userId: string): Observable<UserSession[]> {
    return this.http.get<UserSession[]>(`${environment.apiBaseUrl}/api/v1/auth/sessions/user/${userId}`).pipe(
      catchError(this.handleError)
    );
  }
}
