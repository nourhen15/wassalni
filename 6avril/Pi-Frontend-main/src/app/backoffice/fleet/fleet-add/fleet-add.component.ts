import { Component, OnInit } from '@angular/core';
import { FleetService } from '@frontoffice/fleet/services/fleet.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-fleet-add',
  templateUrl: './fleet-add.component.html',
  styleUrls: ['./fleet-add.component.css']
})
export class FleetAddComponent implements OnInit {

  currentStep = 1;

  routes: any[] = [];
  buses:  any[] = [];

  selectedRoute: any = null;
  selectedBus:   any = null;

  departureTime = '';
  arrivalTime   = '';
  price: number | null = null;

  today = new Date().toISOString().slice(0, 16);

  submitting   = false;
  showSuccess  = false;
  errorMessage = '';

  constructor(private fleetService: FleetService, private router: Router) {}

  ngOnInit(): void {
    this.fleetService.getRoutes().subscribe(data => this.routes = data);
    this.fleetService.getBuses().subscribe(data => {
      // Only offer buses not in maintenance
      this.buses = data.filter((b: any) => b.status !== 'MAINTENANCE' && b.status !== 'RETIRED');
    });
  }

  // ── Validation ────────────────────────────────────────────────────────────

  get isStep1Valid(): boolean { return !!this.selectedRoute; }
  get isStep2Valid(): boolean { return !!this.selectedBus; }

  get isTimeValid(): boolean {
    if (!this.departureTime || !this.arrivalTime) return false;
    return new Date(this.arrivalTime) > new Date(this.departureTime);
  }

  get isStep3Valid(): boolean {
    return !!(this.departureTime && this.arrivalTime && this.price && this.price > 0 && this.isTimeValid);
  }

  // ── Navigation ────────────────────────────────────────────────────────────

  nextStep(): void { this.currentStep++; }
  prevStep(): void { this.currentStep--; }

  // ── Submit ────────────────────────────────────────────────────────────────

  submit(): void {
    if (!this.isStep3Valid) return;
    this.submitting   = true;
    this.errorMessage = '';

    const payload = {
      bus:            this.selectedBus,
      route:          this.selectedRoute,
      departureTime:  this.departureTime,
      arrivalTime:    this.arrivalTime,
      price:          this.price,
      availableSeats: this.selectedBus.capacity   // auto-set from bus capacity
    };

    this.fleetService.createSchedule(payload).subscribe({
      next: () => {
        this.showSuccess = true;
        setTimeout(() => this.router.navigate(['/admin/fleet']), 1400);
      },
      error: () => {
        this.submitting   = false;
        this.errorMessage = 'Failed to create schedule. Please try again.';
      }
    });
  }

  cancel(): void { this.router.navigate(['/admin/fleet']); }
}
