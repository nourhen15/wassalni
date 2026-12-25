import {
  Component, OnInit, OnDestroy, NgZone
} from '@angular/core';
import * as L from 'leaflet';
import { FleetService }   from '../../services/fleet.service';
import { BookingService } from '../../../booking/services/booking.service';
import { Schedule }       from '../../models/schedule.model';
import 'leaflet-rotatedmarker';
export type TripStatus = 'SCHEDULED' | 'IN PROGRESS' | 'COMPLETED';
export type SearchMode  = 'route' | 'booking';

@Component({
  selector: 'app-track-trip',
  templateUrl: './track-trip.component.html',
  styleUrls: ['./track-trip.component.css']
})
export class TrackTripComponent implements OnInit, OnDestroy {

  // ── Search ────────────────────────────────────────────────────────────────
  searchMode: SearchMode = 'route';
  bookingNumber = '';
  fromCity      = '';
  toCity        = '';
  searching     = false;
  searchError   = '';

  // ── City dropdowns ────────────────────────────────────────────────────────
  availableCities: string[] = [];
  availableToCities: string[] = [];

  // ── Data ──────────────────────────────────────────────────────────────────
  allSchedules:   Schedule[] = [];
  searchResults:  Schedule[] = [];
  hasSearched     = false;

  // ── Selected trip ─────────────────────────────────────────────────────────
  selectedSchedule: Schedule | null = null;

  // ── Map internals ─────────────────────────────────────────────────────────
  private map:        L.Map    | null = null;
  private busMarker:  L.Marker | null = null;
  private startMark:  L.CircleMarker | null = null;
  private endMark:    L.CircleMarker | null = null;
  private routeLine:  L.Polyline | null = null;
  private routeCoords: L.LatLngExpression[] = [];

  // ── Animation ─────────────────────────────────────────────────────────────
  private animInterval: any = null;
  animProgress = 0;        // 0 → 1, displayed as progress bar

  // ── City coords fallback ──────────────────────────────────────────────────
  private readonly cityCoords: Record<string, [number, number]> = {
    'Tunis':       [36.8065, 10.1815], 'Sfax':        [34.7406, 10.7603],
    'Sousse':      [35.8245, 10.6346], 'Gabes':       [33.8881, 10.0975],
    'Gafsa':       [34.4250,  8.7842], 'Bizerte':     [37.2744,  9.8739],
    'Nabeul':      [36.4561, 10.7376], 'Monastir':    [35.7643, 10.8113],
    'Mahdia':      [35.5047, 11.0622], 'Kairouan':    [35.6781, 10.0963],
    'Hammamet':    [36.3998, 10.6214], 'Djerba':      [33.8075, 10.8451],
    'Ben Arous':   [36.7532, 10.2282], 'Ariana':      [36.8625, 10.1956],
    'Zaghouan':    [36.4020, 10.1423], 'Siliana':     [36.0836,  9.3709],
    'Le Kef':      [36.1825,  8.7147], 'Kasserine':   [35.1676,  8.8365],
    'Sidi Bouzid': [35.0382,  9.4844], 'Medenine':    [33.3549, 10.5027],
    'Tataouine':   [32.9211, 10.4511], 'Tozeur':      [33.9197,  8.1335],
    'Kebili':      [33.7040,  8.9689], 'Beja':        [36.7256,  9.1817],
    'Jendouba':    [36.5011,  8.7757],
  };

  constructor(
    private fleetService:   FleetService,
    private bookingService: BookingService,
    private ngZone:         NgZone
  ) {}

  ngOnInit(): void {
    this.fleetService.getAllSchedules().subscribe(data => {
      this.allSchedules = data;
      this.updateAvailableCities();
    });
  }

  private updateAvailableCities(): void {
    const cities = new Set<string>();
    this.allSchedules.forEach(s => {
      if (s.route?.departureCity) cities.add(s.route.departureCity);
    });
    this.availableCities = Array.from(cities).sort();
  }

  getAvailableToCities(): string[] {
    if (!this.fromCity) return [];
    const cities = new Set<string>();
    this.allSchedules.forEach(s => {
      if (s.route?.departureCity === this.fromCity && s.route?.arrivalCity) {
        cities.add(s.route.arrivalCity);
      }
    });
    return Array.from(cities).sort();
  }

  ngOnDestroy(): void {
    this.stopAnimation();
    if (this.map) { this.map.remove(); this.map = null; }
  }

  // ── Search ────────────────────────────────────────────────────────────────

  search(): void {
    this.searchError   = '';
    this.hasSearched   = true;
    this.searchResults = [];
    this.searching     = true;

    if (this.searchMode === 'booking') {
      this.searchByBooking();
    } else {
      this.searchByRoute();
    }
  }

  private searchByBooking(): void {
    if (!this.bookingNumber.trim()) {
      this.searchError = 'Please enter a booking number.';
      this.searching   = false;
      return;
    }
    this.bookingService.getBooking(this.bookingNumber.trim()).subscribe({
      next: (booking) => {
        const schedule = this.allSchedules.find(s => s.id === booking.scheduleId);
        if (schedule) {
          this.searchResults = [schedule];
        } else {
          // Schedule not loaded yet — fetch directly
          this.fleetService.getScheduleById(booking.scheduleId).subscribe({
            next:  (s) => { this.searchResults = [s]; this.searching = false; },
            error: ()  => { this.searchError = 'Schedule not found for this booking.'; this.searching = false; }
          });
          return;
        }
        this.searching = false;
      },
      error: () => {
        this.searchError = 'Booking not found. Please check the number and try again.';
        this.searching   = false;
      }
    });
  }

  private searchByRoute(): void {
    const from = this.fromCity.trim().toLowerCase();
    const to   = this.toCity.trim().toLowerCase();

    if (!from && !to) {
      this.searchResults = [...this.allSchedules].sort((a, b) => this.compareTripStatus(a, b));
      this.searching     = false;
      return;
    }

    this.searchResults = this.allSchedules.filter(s => {
      const dep = (s.route?.departureCity ?? '').toLowerCase();
      const arr = (s.route?.arrivalCity   ?? '').toLowerCase();
      const matchFrom = !from || dep.includes(from);
      const matchTo   = !to   || arr.includes(to);
      return matchFrom && matchTo;
    }).sort((a, b) => this.compareTripStatus(a, b));

    if (this.searchResults.length === 0) {
      this.searchError = 'No trips found for this route.';
    }
    this.searching = false;
  }

  onFromCityChange(): void {
    this.toCity = '';
    this.availableToCities = this.getAvailableToCities();
  }

  clearSearch(): void {
    this.bookingNumber = '';
    this.fromCity      = '';
    this.toCity        = '';
    this.availableToCities = [];
    this.searchResults = [];
    this.hasSearched   = false;
    this.searchError   = '';
    this.clearTracking();
  }

  // ── Select trip & init map ────────────────────────────────────────────────

  async selectTrip(schedule: Schedule): Promise<void> {
    this.clearTracking();
    this.selectedSchedule = schedule;

    // Wait one tick for the DOM element to render
    setTimeout(() => this.ngZone.run(() => this.initMap(schedule)), 50);
  }

  backToResults(): void {
    this.clearTracking();
  }

  private clearTracking(): void {
    this.stopAnimation();
    if (this.map) { this.map.remove(); this.map = null; }
    this.busMarker     = null;
    this.startMark     = null;
    this.endMark       = null;
    this.routeLine     = null;
    this.routeCoords   = [];
    this.animProgress  = 0;
    this.selectedSchedule = null;
  }

  // ── Map setup ─────────────────────────────────────────────────────────────

  private async initMap(schedule: Schedule): Promise<void> {
    const r = schedule.route as any;

    const depLat: number = r.departureLat ?? this.cityCoords[r.departureCity]?.[0];
    const depLng: number = r.departureLng ?? this.cityCoords[r.departureCity]?.[1];
    const arrLat: number = r.arrivalLat   ?? this.cityCoords[r.arrivalCity]?.[0];
    const arrLng: number = r.arrivalLng   ?? this.cityCoords[r.arrivalCity]?.[1];

    if (!depLat || !arrLat) return;

    this.map = L.map('track-map', {
      center: [(depLat + arrLat) / 2, (depLng + arrLng) / 2],
      zoom: 7,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 18
    }).addTo(this.map);

    // Fetch road-snapped polyline
    this.routeCoords = await this.fetchOsrmCoords(depLat, depLng, arrLat, arrLng);

    // Draw route line
    this.routeLine = L.polyline(this.routeCoords, {
      color: '#6366f1', weight: 4, opacity: 0.8
    }).addTo(this.map);

    // Start marker
    this.startMark = L.circleMarker([depLat, depLng], {
      radius: 9, color: '#fff', weight: 2, fillColor: '#22c55e', fillOpacity: 1
    }).addTo(this.map);
    this.startMark.bindTooltip(r.departureCity, { permanent: true, direction: 'top', className: 'city-tip' });

    // End marker
    this.endMark = L.circleMarker([arrLat, arrLng], {
      radius: 9, color: '#fff', weight: 2, fillColor: '#ef4444', fillOpacity: 1
    }).addTo(this.map);
    this.endMark.bindTooltip(r.arrivalCity, { permanent: true, direction: 'top', className: 'city-tip' });

    // Bus marker with custom image icon using divIcon
    const bus = L.divIcon({
      className: 'bus-marker-icon',
      html: `<img src="/assets/bus.png" alt="bus" style="width: 30px; height: 50px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));">`,
      iconSize:   [30, 50],
      iconAnchor: [15, 25]
    });

    const startPos = this.routeCoords[0] as [number, number];
    this.busMarker = L.marker(startPos, { icon: bus, zIndexOffset: 1000 }).addTo(this.map);
    this.busMarker.bindTooltip(`Bus ${schedule.bus?.plateNumber ?? ''}`, { direction: 'top' });

    this.map.fitBounds([[depLat, depLng], [arrLat, arrLng]], { padding: [48, 48] });

    this.updateBusPosition();
    this.startAnimation();
  }

  // ── Animation ─────────────────────────────────────────────────────────────

  private startAnimation(): void {
    this.stopAnimation();
    this.animInterval = setInterval(() => {
      this.ngZone.run(() => this.updateBusPosition());
    }, 200);
  }

  private stopAnimation(): void {
    if (this.animInterval) { clearInterval(this.animInterval); this.animInterval = null; }
  }

  private updateBusPosition(): void {
    if (!this.busMarker || !this.routeCoords.length || !this.selectedSchedule) return;

    const progress = this.computeProgress(this.selectedSchedule);
    this.animProgress = progress;

    const idx = Math.min(
      Math.floor(progress * (this.routeCoords.length - 1)),
      this.routeCoords.length - 1
    );
    const pos = this.routeCoords[idx] as L.LatLngExpression;
this.busMarker.setLatLng(pos);

// Get next point to calculate direction
const nextIdx = Math.min(idx + 1, this.routeCoords.length - 1);

const current = L.latLng(this.routeCoords[idx] as [number, number]);
const next    = L.latLng(this.routeCoords[nextIdx] as [number, number]);

const angle = this.getAngle(current, next);

// Apply rotation
(this.busMarker as any).setRotationAngle(angle);
(this.busMarker as any).setRotationOrigin('center');
    // Colour the travelled portion of the route
    if (this.routeLine) {
      const travelledCoords = this.routeCoords.slice(0, idx + 1);
      if ((this.routeLine as any)._travelLine) {
        this.map!.removeLayer((this.routeLine as any)._travelLine);
      }
      if (travelledCoords.length > 1) {
        const travelLine = L.polyline(travelledCoords, {
          color: '#f59e0b', weight: 5, opacity: 0.9
        }).addTo(this.map!);
        (this.routeLine as any)._travelLine = travelLine;
      }
    }
  }

  // ── Status & progress helpers ─────────────────────────────────────────────

  getTripStatus(s: Schedule): TripStatus {
    const now = Date.now();
    const dep = new Date(s.departureTime).getTime();
    const arr = new Date(s.arrivalTime).getTime();
    if (now < dep)  return 'SCHEDULED';
    if (now > arr)  return 'COMPLETED';
    return 'IN PROGRESS';
  }

  private compareTripStatus(a: Schedule, b: Schedule): number {
    // Priority order: IN PROGRESS > SCHEDULED > COMPLETED
    const statusPriority: Record<TripStatus, number> = {
      'IN PROGRESS': 0,
      'SCHEDULED': 1,
      'COMPLETED': 2
    };

    const statusA = this.getTripStatus(a);
    const statusB = this.getTripStatus(b);
    const priorityA = statusPriority[statusA];
    const priorityB = statusPriority[statusB];

    // If statuses are different, sort by priority
    if (priorityA !== priorityB) {
      return priorityA - priorityB;
    }

    // If same status, sort by departure time (earlier first for scheduled, later first for completed)
    const depA = new Date(a.departureTime).getTime();
    const depB = new Date(b.departureTime).getTime();

    if (statusA === 'COMPLETED') {
      // For completed, show more recent first
      return depB - depA;
    } else {
      // For scheduled and in progress, show earlier first
      return depA - depB;
    }
  }

  private computeProgress(s: Schedule): number {
    const now = Date.now();
    const dep = new Date(s.departureTime).getTime();
    const arr = new Date(s.arrivalTime).getTime();
    if (now <= dep) return 0;
    if (now >= arr) return 1;
    return (now - dep) / (arr - dep);
  }

  get progressPercent(): number {
    return Math.round(this.animProgress * 100);
  }

  // ── Trip timeline stops ────────────────────────────────────────────────────

  getStops(): { name: string; status: 'passed' | 'current' | 'upcoming' }[] {
    if (!this.selectedSchedule?.route) return [];

    const progress = this.animProgress;
    const depCity = this.selectedSchedule.route.departureCity || 'Departure';
    const arrCity = this.selectedSchedule.route.arrivalCity || 'Arrival';
    const midpointCity = 'Midpoint'; // or could derive from route waypoints

    let depStatus: 'passed' | 'current' | 'upcoming' = 'upcoming';
    let midStatus: 'passed' | 'current' | 'upcoming' = 'upcoming';
    let arrStatus: 'passed' | 'current' | 'upcoming' = 'upcoming';

    if (progress === 0) {
      depStatus = 'current';
    } else if (progress > 0 && progress < 0.5) {
      depStatus = 'passed';
      midStatus = 'current';
    } else if (progress >= 0.5 && progress < 1) {
      depStatus = 'passed';
      midStatus = 'passed';
      arrStatus = 'current';
    } else if (progress === 1) {
      depStatus = 'passed';
      midStatus = 'passed';
      arrStatus = 'passed';
    }

    return [
      { name: depCity, status: depStatus },
      { name: midpointCity, status: midStatus },
      { name: arrCity, status: arrStatus }
    ];
  }

  // ── Formatting ────────────────────────────────────────────────────────────

  formatTime(dt: string): string {
    if (!dt) return '—';
    return new Date(dt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  }

  formatDate(dt: string): string {
    if (!dt) return '—';
    return new Date(dt).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
  }

  formatDuration(dep: string, arr: string): string {
    const m = Math.floor((new Date(arr).getTime() - new Date(dep).getTime()) / 60000);
    const h = Math.floor(m / 60);
    return h > 0 ? `${h}h ${m % 60}m` : `${m}m`;
  }

  // ── OSRM helper ───────────────────────────────────────────────────────────

  private async fetchOsrmCoords(
    depLat: number, depLng: number,
    arrLat: number, arrLng: number
  ): Promise<L.LatLngExpression[]> {
    try {
      const url  = `https://router.project-osrm.org/route/v1/driving/${depLng},${depLat};${arrLng},${arrLat}?overview=full&geometries=geojson`;
      const res  = await fetch(url);
      const json = await res.json();
      if (json.routes?.length > 0) {
        return json.routes[0].geometry.coordinates.map(
          (c: [number, number]) => [c[1], c[0]] as L.LatLngExpression
        );
      }
    } catch { }
    return [[depLat, depLng], [arrLat, arrLng]];
  }
  private getAngle(from: L.LatLng, to: L.LatLng): number {
  const dx = to.lng - from.lng;
  const dy = to.lat - from.lat;
  return Math.atan2(dy, dx) * (180 / Math.PI);
}
}
