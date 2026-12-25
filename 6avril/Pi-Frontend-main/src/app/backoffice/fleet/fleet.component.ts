import { Component, OnInit } from '@angular/core';
import { FleetService } from '@frontoffice/fleet/services/fleet.service';
import { DriverAssignmentService, DriverAssignmentDTO } from '@frontoffice/fleet/services/driver-assignment.service';
import { Router } from '@angular/router';

export type Tab = 'schedules' | 'buses' | 'routes';
export type ScheduleStatus = 'AVAILABLE' | 'FULL' | 'EXPIRED';

@Component({
  selector: 'app-fleet',
  templateUrl: './fleet.component.html',
  styleUrls: ['./fleet.component.css']
})
export class FleetComponent implements OnInit {

  activeTab: Tab = 'schedules';

  buses:     any[] = [];
  routes:    any[] = [];
  schedules: any[] = [];

  // ── Filters ──────────────────────────────────────────────────────────────
  filterRoute  = '';
  filterStatus: '' | ScheduleStatus = '';
  filterDate   = '';

  // ── Pagination ────────────────────────────────────────────────────────────
  schedulePage = 1; schedulePageSize = 8;
  busPage      = 1; busPageSize      = 6;
  routePage    = 1; routePageSize    = 6;

  // ── Pending proposals banner ──────────────────────────────────────────────
  pendingProposalsCount = 0;

  // ── Notification toast ────────────────────────────────────────────────────
  notification = { show: false, message: '', type: 'success' };

  // ── Edit schedule modal ───────────────────────────────────────────────────
  showEditModal  = false;
  editSchedule:  any = {};
  editBusId:     number | null = null;
  editRouteId:   number | null = null;

  // ── Delete confirmation modal ─────────────────────────────────────────────
  showDeleteConfirm = false;
  pendingDeleteId:  number | null = null;

  // ── Add Bus modal ─────────────────────────────────────────────────────────
  showAddBusModal = false;
  newBus = { plateNumber: '', capacity: null as number | null, status: 'AVAILABLE' };

  // ── Add Route modal ───────────────────────────────────────────────────────
  showAddRouteModal = false;
  newRoute = { departureCity: '', arrivalCity: '' };

  // ── Driver Assignment ─────────────────────────────────────────────────────
  private readonly STORAGE_KEY = 'fleet_driver_assignments';
  assignmentResult: { [scheduleId: number]: DriverAssignmentDTO } = {};
  assigningScheduleId: number | null = null;

  constructor(
    private fleetService: FleetService,
    private driverAssignmentService: DriverAssignmentService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.restoreAssignmentsFromStorage();
    this.loadAll();
this.fleetService.getPendingProposalsCount().subscribe(count => this.pendingProposalsCount = count);
  }

  loadAll(): void {
    this.fleetService.getBuses().subscribe(data    => this.buses     = data);
    this.fleetService.getRoutes().subscribe(data   => this.routes    = data);
    this.fleetService.getSchedules().subscribe(data => this.schedules = data);
  }

  // ── Status ────────────────────────────────────────────────────────────────

  getScheduleStatus(s: any): ScheduleStatus {
    if (new Date(s.departureTime) < new Date()) return 'EXPIRED';
    if (s.availableSeats === 0)                  return 'FULL';
    return 'AVAILABLE';
  }

  // ── Filters ───────────────────────────────────────────────────────────────

  get filteredSchedules(): any[] {
    return this.schedules.filter(s => {
      const route = `${s.route?.departureCity ?? ''} ${s.route?.arrivalCity ?? ''}`.toLowerCase();
      const matchRoute  = !this.filterRoute  || route.includes(this.filterRoute.toLowerCase());
      const matchStatus = !this.filterStatus || this.getScheduleStatus(s) === this.filterStatus;
      const matchDate   = !this.filterDate   || (s.departureTime ?? '').startsWith(this.filterDate);
      return matchRoute && matchStatus && matchDate;
    });
  }

  get hasActiveFilters(): boolean {
    return !!(this.filterRoute || this.filterStatus || this.filterDate);
  }

  clearFilters(): void {
    this.filterRoute  = '';
    this.filterStatus = '';
    this.filterDate   = '';
    this.schedulePage = 1;
  }

  onFilterChange(): void {
    this.schedulePage = 1;
  }

  // ── Pagination ────────────────────────────────────────────────────────────

  get paginatedSchedules(): any[] {
    const start = (this.schedulePage - 1) * this.schedulePageSize;
    return this.filteredSchedules.slice(start, start + this.schedulePageSize);
  }

  get totalSchedulePages(): number {
    return Math.max(1, Math.ceil(this.filteredSchedules.length / this.schedulePageSize));
  }

  get schedulePageNumbers(): number[] {
    return Array.from({ length: this.totalSchedulePages }, (_, i) => i + 1);
  }

  get paginatedBuses(): any[] {
    const s = (this.busPage - 1) * this.busPageSize;
    return this.buses.slice(s, s + this.busPageSize);
  }

  get paginatedRoutes(): any[] {
    const s = (this.routePage - 1) * this.routePageSize;
    return this.routes.slice(s, s + this.routePageSize);
  }

  // ── Create ────────────────────────────────────────────────────────────────

  goToCreate(): void {
    this.router.navigate(['/admin/fleet/fleet-add']);
  }

  // ── Edit schedule modal ───────────────────────────────────────────────────

  openEdit(schedule: any): void {
    this.editSchedule = { ...schedule };
    this.editBusId    = schedule.bus?.id    ?? null;
    this.editRouteId  = schedule.route?.id  ?? null;
    this.showEditModal = true;
  }

  saveEdit(): void {
    if (!this.editSchedule.price || this.editSchedule.price <= 0) {
      this.showNotification('Price must be greater than 0', 'error'); return;
    }
    if (!this.editSchedule.departureTime || !this.editSchedule.arrivalTime) {
      this.showNotification('Departure and arrival time are required', 'error'); return;
    }
    if (new Date(this.editSchedule.arrivalTime) <= new Date(this.editSchedule.departureTime)) {
      this.showNotification('Arrival must be after departure', 'error'); return;
    }

    const selectedBus   = this.buses.find(b  => b.id  === this.editBusId)   ?? this.editSchedule.bus;
    const selectedRoute = this.routes.find(r => r.id  === this.editRouteId) ?? this.editSchedule.route;

    const payload = { ...this.editSchedule, bus: selectedBus, route: selectedRoute };

    this.fleetService.updateSchedule(this.editSchedule.id, payload).subscribe({
      next: () => { this.closeEdit(); this.loadAll(); this.showNotification('Schedule updated'); },
      error: ()  => this.showNotification('Update failed', 'error')
    });
  }

  closeEdit(): void { this.showEditModal = false; }

  // ── Delete confirmation ───────────────────────────────────────────────────

  confirmDelete(id: number): void {
    this.pendingDeleteId  = id;
    this.showDeleteConfirm = true;
  }

  cancelDelete(): void {
    this.pendingDeleteId   = null;
    this.showDeleteConfirm = false;
  }

  executeDelete(): void {
    if (this.pendingDeleteId === null) return;
    const id = this.pendingDeleteId;
    this.fleetService.deleteSchedule(id).subscribe({
      next: () => {
        this.schedules = this.schedules.filter(s => s.id !== id);
        delete this.assignmentResult[id];
        this.saveAssignmentsToStorage();
        this.cancelDelete();
        this.showNotification('Schedule deleted');
      },
      error: () => { this.cancelDelete(); this.showNotification('Delete failed', 'error'); }
    });
  }

  // ── Bus management ────────────────────────────────────────────────────────

  deleteBus(id: number): void {
    if (!confirm('Delete this bus?')) return;
    this.fleetService.deleteBus(id).subscribe({
      next: () => { this.loadAll(); this.showNotification('Bus deleted'); },
      error: ()  => this.showNotification('Cannot delete: bus is assigned to a schedule', 'error')
    });
  }

  // ── Route management ──────────────────────────────────────────────────────

  deleteRoute(id: number): void {
    if (!confirm('Delete this route?')) return;
    this.fleetService.deleteRoute(id).subscribe({
      next: () => { this.loadAll(); this.showNotification('Route deleted'); },
      error: ()  => this.showNotification('Cannot delete: route is used in a schedule', 'error')
    });
  }

  // ── Add Bus ───────────────────────────────────────────────────────────────

  openAddBus(): void {
    this.newBus = { plateNumber: '', capacity: null, status: 'AVAILABLE' };
    this.showAddBusModal = true;
  }

  closeAddBus(): void { this.showAddBusModal = false; }

  get isPlateInvalid(): boolean {
    return !!(this.newBus.plateNumber && !/^[0-9]{3}TU[0-9]{3}$/.test(this.newBus.plateNumber));
  }

  get isCapacityInvalid(): boolean {
    return this.newBus.capacity !== null && this.newBus.capacity < 10;
  }

  get isBusFormValid(): boolean {
    return !!(
      this.newBus.plateNumber &&
      !this.isPlateInvalid &&
      this.newBus.capacity !== null &&
      this.newBus.capacity >= 10
    );
  }

  saveNewBus(): void {
    if (!this.isBusFormValid) return;
    this.fleetService.createBus(this.newBus).subscribe({
      next: () => { this.closeAddBus(); this.loadAll(); this.showNotification('Bus added successfully'); },
      error: ()  => this.showNotification('Failed to add bus', 'error')
    });
  }

  // ── Add Route ─────────────────────────────────────────────────────────────

  openAddRoute(): void {
    this.newRoute = { departureCity: '', arrivalCity: '' };
    this.showAddRouteModal = true;
  }

  closeAddRoute(): void { this.showAddRouteModal = false; }

  get isRouteFormValid(): boolean {
    const dep = this.newRoute.departureCity.trim();
    const arr = this.newRoute.arrivalCity.trim();
    return (
      dep.length >= 3 && arr.length >= 3 &&
      /^[A-Za-z ]{3,}$/.test(dep) && /^[A-Za-z ]{3,}$/.test(arr) &&
      dep.toLowerCase() !== arr.toLowerCase()
    );
  }

  saveNewRoute(): void {
    if (!this.isRouteFormValid) return;
    this.fleetService.createRoute(this.newRoute).subscribe({
      next: () => { this.closeAddRoute(); this.loadAll(); this.showNotification('Route added successfully'); },
      error: ()  => this.showNotification('Failed to add route', 'error')
    });
  }

  // ── Driver Assignment ─────────────────────────────────────────────────────

  assignDriver(scheduleId: number): void {
    this.assigningScheduleId = scheduleId;
    this.driverAssignmentService.assignDriver(scheduleId).subscribe({
      next: (result) => {
        this.assignmentResult[scheduleId] = result;
        this.saveAssignmentsToStorage();
        this.assigningScheduleId = null;
        this.showNotification(`Driver "${this.getDriverLabel(result)}" assigned`);
      },
      error: (err) => {
        this.assigningScheduleId = null;
        this.showNotification(err.error?.error || 'Assignment failed', 'error');
      }
    });
  }

  getDriverLabel(a: DriverAssignmentDTO): string {
    return a.driverName?.trim() || a.driverEmail || a.driverId;
  }

  private restoreAssignmentsFromStorage(): void {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      if (saved) this.assignmentResult = JSON.parse(saved);
    } catch {
      localStorage.removeItem(this.STORAGE_KEY);
    }
  }

  private saveAssignmentsToStorage(): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.assignmentResult));
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  formatDateTime(dt: string): string {
    if (!dt) return '—';
    const d = new Date(dt);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
      + ' · '
      + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  }

  isBusInUse(busId: number):   boolean { return this.schedules.some(s => s.bus?.id   === busId); }
  isRouteInUse(routeId: number): boolean { return this.schedules.some(s => s.route?.id === routeId); }

  showNotification(message: string, type: 'success' | 'error' = 'success'): void {
    this.notification = { show: true, message, type };
    setTimeout(() => this.notification.show = false, 3200);
  }
}
