import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Schedule } from '../models/schedule.model';
import { environment } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class FleetService {

  private apiUrl = `${environment.apiBaseUrl}/api/v1/fleet`;

  constructor(private http: HttpClient) {}

  // ===== BUS =====
  getBuses(): Observable<any> {
    return this.http.get(`${this.apiUrl}/buses`);
  }

  updateBus(id: number, bus: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/buses/${id}`, bus);
  }

  deleteBus(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/buses/${id}`);
  }

  createBus(bus: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/buses`, bus);
  }

  // ===== ROUTE =====
  getRoutes(): Observable<any> {
    return this.http.get(`${this.apiUrl}/routes`);
  }

  updateRoute(id: number, route: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/routes/${id}`, route);
  }

  deleteRoute(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/routes/${id}`);
  }

  createRoute(route: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/routes`, route);
  }

  // ===== SCHEDULE =====
  getSchedules(): Observable<Schedule[]> {
    return this.http.get<Schedule[]>(`${this.apiUrl}/schedules`);
  }

  getScheduleById(id: number): Observable<Schedule> {
    return this.http.get<Schedule>(`${this.apiUrl}/schedules/${id}`);
  }

  updateSchedule(id: number, schedule: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/schedules/${id}`, schedule);
  }

  deleteSchedule(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/schedules/${id}`);
  }

  createSchedule(schedule: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/schedules`, schedule);
  }

  // Your branch — fetches real booked seat labels for a given schedule
  getBookedSeats(scheduleId: number): Observable<string[]> {
    return this.http.get<string[]>(
      `${this.apiUrl.replace('/fleet', '')}/bookings/booked-seats`,
      { params: { scheduleId: scheduleId.toString() } }
    );
  }

  // Friend's branch — additional schedule & recommendation endpoints
  getAllSchedules(): Observable<Schedule[]> {
    return this.http.get<Schedule[]>(`${this.apiUrl}/schedules/all`);
  }

  getRecommendations(from: string, to: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/routes/recommendation`, {
      params: { from, to }
    });
  }

  getTopRecommendations(limit: number = 6): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/routes/recommendation/all`, {
      params: { limit: limit.toString() }
    });
  }

  getDestinationsFrom(city: string): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/routes/from/${encodeURIComponent(city)}`);
  }

  // ===== SCHEDULE PROPOSALS =====
  getPendingProposals(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/schedule-proposals/pending`);
  }

  getPendingProposalsCount(): Observable<number> {
    return new Observable(observer => {
      this.getPendingProposals().subscribe({
        next: list => { observer.next(list.length); observer.complete(); },
        error: ()   => { observer.next(0);           observer.complete(); }
      });
    });
  }

  approveProposal(id: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/schedule-proposals/${id}/approve`, {});
  }

  dismissProposal(id: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/schedule-proposals/${id}/dismiss`, {});
  }

  runAnalysis(): Observable<any> {
    return this.http.post(`${this.apiUrl}/schedule-proposals/run-analysis`, {});
  }
}