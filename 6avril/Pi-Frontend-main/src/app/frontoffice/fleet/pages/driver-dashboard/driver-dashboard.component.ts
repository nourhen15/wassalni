// PATH: src/app/frontoffice/fleet/pages/driver-dashboard/driver-dashboard.component.ts
// ACTION: CREATE new file (also create the folder driver-dashboard/)

import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../../../shared/services/auth.service';
import {
  DriverAssignmentService,
  DriverAssignmentDTO
} from '../../services/driver-assignment.service';

@Component({
  selector: 'app-driver-dashboard',
  templateUrl: './driver-dashboard.component.html',
  styleUrls: ['./driver-dashboard.component.css']
})
export class DriverDashboardComponent implements OnInit {

  assignments: DriverAssignmentDTO[] = [];
  loading    = true;
  error      = '';
  driverName = '';

  constructor(
    private authService: AuthService,
    private assignmentService: DriverAssignmentService
  ) {}

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    if (!user) {
      this.error   = 'You are not logged in.';
      this.loading = false;
      return;
    }

    this.driverName = user.username;

    this.assignmentService.getMyAssignments(user.id).subscribe({
      next: (data) => {
        this.assignments = data.sort(
          (a, b) => new Date(a.departureTime).getTime() - new Date(b.departureTime).getTime()
        );
        this.loading = false;
      },
      error: () => {
        this.error   = 'Could not load your schedule. Please try again later.';
        this.loading = false;
      }
    });
  }

  getTripStatus(dep: string, arr: string): 'upcoming' | 'current' | 'completed' {
    const now   = Date.now();
    const start = new Date(dep).getTime();
    const end   = new Date(arr).getTime();
    if (now < start) return 'upcoming';
    if (now <= end)  return 'current';
    return 'completed';
  }

  badgeClass(dep: string, arr: string): string {
    const s = this.getTripStatus(dep, arr);
    return s === 'current'  ? 'badge badge-success'
      : s === 'upcoming' ? 'badge badge-primary'
        :                    'badge badge-secondary';
  }

  badgeLabel(dep: string, arr: string): string {
    const s = this.getTripStatus(dep, arr);
    return s === 'current' ? '🟢 On Trip' : s === 'upcoming' ? '🔵 Upcoming' : '⚫ Completed';
  }

  get upcomingCount(): number {
    return this.assignments.filter(
      a => this.getTripStatus(a.departureTime, a.arrivalTime) === 'upcoming'
    ).length;
  }

  get currentCount(): number {
    return this.assignments.filter(
      a => this.getTripStatus(a.departureTime, a.arrivalTime) === 'current'
    ).length;
  }

  get completedCount(): number {
    return this.assignments.filter(
      a => this.getTripStatus(a.departureTime, a.arrivalTime) === 'completed'
    ).length;
  }
}
