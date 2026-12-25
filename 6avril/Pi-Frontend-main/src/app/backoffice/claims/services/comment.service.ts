// src/app/backoffice/claims/services/comment.service.ts

import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CommentDTO, CommentResponse } from '../models/comment.model';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CommentService {

  private readonly apiUrl = `${environment.apiBaseUrl}/api/v1/reclamation/comments`;

  constructor(private http: HttpClient) {}

  // Récupérer tous les commentaires d'une réclamation
  getByReclamation(reclamationId: string): Observable<CommentResponse[]> {
    return this.http.get<CommentResponse[]>(
      `${this.apiUrl}/reclamation/${reclamationId}`
    );
  }

  // Admin envoie une réponse
  create(dto: CommentDTO): Observable<CommentResponse> {
    return this.http.post<CommentResponse>(this.apiUrl, dto);
  }

  // Supprimer un commentaire
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
  suggestReply(complaint: string, type?: string, priority?: string): Observable<any> {
  return this.http.post<any>(
    'http://localhost:5000/suggest-reply',
    { complaint, type, priority }
  );
}
}