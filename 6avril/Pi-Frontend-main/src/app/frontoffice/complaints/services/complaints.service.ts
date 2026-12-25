import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { Reclamation, ReclamationDTO } from '../models/reclamation';
import { AuthService } from '../../../shared/services/auth.service';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ComplaintsService {

  private readonly apiUrl = `${environment.apiBaseUrl}/api/v1/reclamation`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  createReclamation(data: ReclamationDTO): Observable<Reclamation> {
    const userId = this.authService.getCurrentUserId();
    if (!userId) {
      return throwError(() => new Error('User not authenticated'));
    }
    return this.http.post<Reclamation>(this.apiUrl, { ...data, userId });
  }

  getAll(): Observable<Reclamation[]> {
    return this.http.get<Reclamation[]>(this.apiUrl);
  }

  getMyReclamations(): Observable<Reclamation[]> {
    const userId = this.authService.getCurrentUserId();
    if (!userId) {
      return throwError(() => new Error('User not authenticated'));
    }
    return this.http.get<Reclamation[]>(`${this.apiUrl}/user/${userId}`);
  }

  getById(id: string): Observable<Reclamation> {
    return this.http.get<Reclamation>(`${this.apiUrl}/${id}`);
  }

  updateStatus(id: string, status: string): Observable<Reclamation> {
    return this.http.put<Reclamation>(
      `${this.apiUrl}/${id}/status`,
      null,
      { params: { status } }
    );
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
  uploadImage(reclamationId: string, file: File): Observable<any> {
  const formData = new FormData();
  formData.append('file', file);
  return this.http.post(
    `${this.apiUrl}/${reclamationId}/image`,
    formData
    // ✅ Ne pas mettre Content-Type — Angular le gère automatiquement pour FormData
  );
}
analyzeImage(file: File): Observable<any> {
  const formData = new FormData();
  formData.append('file', file);
  return this.http.post<any>('http://localhost:5001/analyze', formData);
}
}