import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, switchMap, tap } from 'rxjs';
import { AuthService, AuthResponse } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class FaceIdService {
  private apiUrl = 'http://localhost:9090/api/v1/auth/face';

  constructor(private http: HttpClient, private authService: AuthService) {}

  registerFace(base64Image: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, { image: base64Image });
  }

  loginWithFace(email: string, base64Image: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, { email, image: base64Image }).pipe(
      tap(response => {
        if (response.token) {
          // Store token using the existing AuthService logic
          this.authService.storeAuthData(response);
        }
      })
    );
  }
}
