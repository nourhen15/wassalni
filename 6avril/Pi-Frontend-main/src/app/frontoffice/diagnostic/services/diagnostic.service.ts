// src/app/frontoffice/diagnostic/services/diagnostic.service.ts
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  DiagnosticDTO,
  DiagnosticResponse,
  MaintenanceDTO,
  MaintenanceResponse
} from '../model/diagnostic.model';
import { environment } from '../../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class DiagnosticService {

  private readonly diagUrl  = `${environment.apiBaseUrl}/api/v1/diagnostic/diagnostics`;
  private readonly maintUrl = `${environment.apiBaseUrl}/api/v1/diagnostic/maintenances`;

  constructor(private http: HttpClient) {}

  createDiagnostic(data: DiagnosticDTO): Observable<DiagnosticResponse> {
    return this.http.post<DiagnosticResponse>(this.diagUrl, data);
  }

  getAll(): Observable<DiagnosticResponse[]> {
    return this.http.get<DiagnosticResponse[]>(this.diagUrl);
  }

  getById(id: string): Observable<DiagnosticResponse> {
    return this.http.get<DiagnosticResponse>(`${this.diagUrl}/${id}`);
  }

  getByBus(busId: string): Observable<DiagnosticResponse[]> {
    return this.http.get<DiagnosticResponse[]>(`${this.diagUrl}/bus/${busId}`);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.diagUrl}/${id}`);
  }

  createMaintenance(data: MaintenanceDTO): Observable<MaintenanceResponse> {
    return this.http.post<MaintenanceResponse>(this.maintUrl, data);
  }

  getAllMaintenances(): Observable<MaintenanceResponse[]> {
    return this.http.get<MaintenanceResponse[]>(this.maintUrl);
  }

  getMaintenancesByBus(busId: string): Observable<MaintenanceResponse[]> {
    return this.http.get<MaintenanceResponse[]>(`${this.maintUrl}/bus/${busId}`);
  }

  startMaintenance(id: string): Observable<MaintenanceResponse> {
    return this.http.put<MaintenanceResponse>(`${this.maintUrl}/${id}/start`, null);
  }

  completeMaintenance(id: string): Observable<MaintenanceResponse> {
    return this.http.put<MaintenanceResponse>(`${this.maintUrl}/${id}/complete`, null);
  }

  deleteMaintenance(id: string): Observable<void> {
    return this.http.delete<void>(`${this.maintUrl}/${id}`);
  }
}