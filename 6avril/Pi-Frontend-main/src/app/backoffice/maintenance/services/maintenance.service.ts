import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface MaintenanceResponse {
  id: string;
  busId: Number;
  diagnosticId?: string;
  type: string;
  description: string;
  statut: string;
  dateCreation: string;
  dateDebut?: string;
  dateFin?: string;
}

export interface MaintenanceDTO {
  busId: Number;
  diagnosticId?: string;
  type: string;
  description: string;
}

@Injectable({
  providedIn: 'root'
})
export class MaintenanceService {

  private readonly apiUrl = 
    `${environment.apiBaseUrl}/api/v1/diagnostic/maintenances`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<MaintenanceResponse[]> {
    return this.http.get<MaintenanceResponse[]>(this.apiUrl);
  }

  getById(id: string): Observable<MaintenanceResponse> {
    return this.http.get<MaintenanceResponse>(`${this.apiUrl}/${id}`);
  }

  getByBus(busId: string): Observable<MaintenanceResponse[]> {
    return this.http.get<MaintenanceResponse[]>(
      `${this.apiUrl}/bus/${busId}`
    );
  }

  create(dto: MaintenanceDTO): Observable<MaintenanceResponse> {
    return this.http.post<MaintenanceResponse>(this.apiUrl, dto);
  }

  update(id: string, dto: MaintenanceDTO): Observable<MaintenanceResponse> {
    return this.http.put<MaintenanceResponse>(`${this.apiUrl}/${id}`, dto);
  }

  start(id: string): Observable<MaintenanceResponse> {
    return this.http.put<MaintenanceResponse>(
      `${this.apiUrl}/${id}/start`, null
    );
  }

  complete(id: string): Observable<MaintenanceResponse> {
    return this.http.put<MaintenanceResponse>(
      `${this.apiUrl}/${id}/complete`, null
    );
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}