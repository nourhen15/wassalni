import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class BookingService {

  private apiUrl = 'http://localhost:9090/api/v1/bookings';

  constructor(private http: HttpClient) {}

  getAll() {
  return this.http.get<any[]>('http://localhost:9090/api/v1/bookings');
 }

  create(booking: any) {
    return this.http.post(this.apiUrl, booking);
  }

  confirm(id: string) {
    return this.http.put(`${this.apiUrl}/${id}/confirm`, {
      method: 'CARD'
    });
  }

  cancel(id: string) {
    return this.http.put(`${this.apiUrl}/${id}/cancel`, {});
  }
  getById(id: string) {
  return this.http.get<any>(`${this.apiUrl}/${id}`);
}

update(id: string, booking: any) {
  return this.http.put<any>(`${this.apiUrl}/${id}`, booking);
}

delete(id: string) {
  return this.http.delete(`${this.apiUrl}/${id}`);
}
}