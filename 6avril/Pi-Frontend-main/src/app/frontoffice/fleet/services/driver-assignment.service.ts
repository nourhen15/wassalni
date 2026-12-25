// PATH: src/app/frontoffice/fleet/services/driver-assignment.service.ts
// ACTION: CREATE new file

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface DriverAssignmentDTO {
  assignmentId: number;
  driverId: string;
  driverName: string;
  driverEmail: string;
  scheduleId: number;
  departureTime: string;
  arrivalTime: string;
  routeDeparture: string;
  routeArrival: string;
  busPlate: string;
  assignedAt: string;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class DriverAssignmentService {

  private base = `${environment.apiBaseUrl}/api/v1/fleet`;

  constructor(private http: HttpClient) {}

  /** Admin: assign the best available driver to a schedule */
  assignDriver(scheduleId: number): Observable<DriverAssignmentDTO> {
    return this.http.post<DriverAssignmentDTO>(
      `${this.base}/schedules/${scheduleId}/assign-driver`,
      {}
    );
  }

  /** Admin: get the assignment for a specific schedule (404 if none assigned) */
  getScheduleAssignment(scheduleId: number): Observable<DriverAssignmentDTO> {
    return this.http.get<DriverAssignmentDTO>(
      `${this.base}/schedules/${scheduleId}/assignment`
    );
  }

  /** Driver: get all schedules assigned to this driver */
  getMyAssignments(driverId: string): Observable<DriverAssignmentDTO[]> {
    return this.http.get<DriverAssignmentDTO[]>(
      `${this.base}/drivers/${driverId}/assignments`
    );
  }
}
