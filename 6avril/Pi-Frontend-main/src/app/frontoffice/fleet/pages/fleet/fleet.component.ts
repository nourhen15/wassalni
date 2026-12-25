import { Component, OnInit, OnDestroy, AfterViewInit, NgZone } from '@angular/core';
import { Router } from '@angular/router';
import { FleetService } from '../../../fleet/services/fleet.service';
import { BookingService } from '../../../booking/services/booking.service';
import { CreateBookingRequest } from '../../../booking/services/booking.service';
import { Schedule } from '../../../fleet/models/schedule.model';
import { Booking } from '../../../payment/models/booking.model';
import * as L from 'leaflet';

export interface Seat {
  number: number;
  label: string;
  available: boolean;
  selected: boolean;
  row: number;
  col: number; // 0=left-window, 1=left-aisle, 2=right-aisle, 3=right-window
}

type FilterType = 'all' | 'available' | 'today' | 'tomorrow';

@Component({
  selector: 'app-fleet',
  templateUrl: './fleet.component.html',
  styleUrls: ['./fleet.component.css']
})
export class FleetComponent implements OnInit, AfterViewInit, OnDestroy {

  // ── DATA ─────────────────────────────────────────────────
  allSchedules: Schedule[] = [];
  filteredSchedules: Schedule[] = [];
  rankedSchedules: Schedule[] = [];
  cities: string[] = [];
  allRoutes: any[] = [];

  // ── FILTER & SEARCH (your branch) ────────────────────────
  activeFilter: FilterType = 'all';
  searchQuery = '';

  // ── ADVANCED SEARCH (friend's branch) ────────────────────
  selectedFrom = '';
  selectedTo   = '';
  selectedDate = '';
  hasSearched  = false;

  // ── STEP PROGRESS (your branch) ──────────────────────────
  step: 'schedules' | 'seats' | 'confirm' = 'schedules';

  // ── MAP LAYERS (friend's branch) ─────────────────────────
  private map!: L.Map;
  private routeLayers: Map<number, { line: L.Polyline; pin: L.Marker }> = new Map();
  private networkLayers: L.Layer[] = [];
  selectedScheduleId: number | null = null;

  // ── MAP CITY MARKERS ─────────────────────────────────────
  private readonly cityCoords: Record<string, [number, number]> = {
    'Tunis':       [36.8065, 10.1815],
    'Sfax':        [34.7406, 10.7603],
    'Sousse':      [35.8245, 10.6346],
    'Gabes':       [33.8881, 10.0975],
    'Gafsa':       [34.4250,  8.7842],
    'Bizerte':     [37.2744,  9.8739],
    'Nabeul':      [36.4561, 10.7376],
    'Monastir':    [35.7643, 10.8113],
    'Mahdia':      [35.5047, 11.0622],
    'Kairouan':    [35.6781, 10.0963],
    'Hammamet':    [36.3998, 10.6214],
    'Djerba':      [33.8075, 10.8451],
    'Ben Arous':   [36.7532, 10.2282],
    'Ariana':      [36.8625, 10.1956],
    'Zaghouan':    [36.4020, 10.1423],
    'Siliana':     [36.0836,  9.3709],
    'Le Kef':      [36.1825,  8.7147],
    'Kasserine':   [35.1676,  8.8365],
    'Sidi Bouzid': [35.0382,  9.4844],
    'Medenine':    [33.3549, 10.5027],
    'Tataouine':   [32.9211, 10.4511],
    'Tozeur':      [33.9197,  8.1335],
    'Kebili':      [33.7040,  8.9689],
    'Beja':        [36.7256,  9.1817],
    'Jendouba':    [36.5011,  8.7757],
  };

  private cityCircleMarkers = new Map<string, L.CircleMarker>();
  private selectionPolyline: L.Polyline | null = null;

  mapSelectionStep          = 0;
  mapAvailableDestinations: string[] = [];
  destinationsLoading       = false;

  // ── SEAT MAP ─────────────────────────────────────────────
  showSeatMap      = false;
  selectedSchedule: Schedule | null = null;
  seatMap:          Seat[] = [];
  selectedSeats:    Seat[] = [];
  isBooking        = false;
  bookingError     = '';

  // ── PAGINATION ───────────────────────────────────────────
  currentPage = 1;
  pageSize    = 8;

  constructor(
    private fleetService: FleetService,
    private bookingService: BookingService,
    private router: Router,
    private ngZone: NgZone
  ) {}

  ngOnInit(): void {
    this.fleetService.getRoutes().subscribe({
      next: (routes: any[]) => {
        this.allRoutes = routes;
        const citySet = new Set<string>();
        routes.forEach(r => {
          if (r.departureCity) citySet.add(r.departureCity);
          if (r.arrivalCity)   citySet.add(r.arrivalCity);
        });
        this.cities = Array.from(citySet).sort();
        this.loadCityMarkers();
      }
    });

    this.fleetService.getSchedules().subscribe({
      next: (data: Schedule[]) => {
        this.allSchedules      = data;
        this.filteredSchedules = data;
        this.rankedSchedules   = this.rankSchedules(data);
        this.applyFilters();
        setTimeout(() => this.drawNetworkOverview(), 300);
      },
      error: (err: any) => console.error(err)
    });
  }

  ngAfterViewInit(): void {
    this.initMap();
    this.loadCityMarkers();
  }

  ngOnDestroy(): void {
    if (this.map) this.map.remove();
  }

  // ── FILTER & SEARCH (your branch) ────────────────────────
  setFilter(filter: FilterType): void {
    this.activeFilter = filter;
    this.currentPage  = 1;
    this.applyFilters();
  }

  onSearch(query: string): void {
    this.searchQuery = query;
    this.currentPage = 1;
    this.applyFilters();
  }

  applyFilters(): void {
    const now      = new Date();
    const today    = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    let result = [...this.allSchedules];

    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      result = result.filter(s =>
        s.route?.departureCity?.toLowerCase().includes(q) ||
        s.route?.arrivalCity?.toLowerCase().includes(q)   ||
        s.bus?.plateNumber?.toLowerCase().includes(q)
      );
    }

    switch (this.activeFilter) {
      case 'available':
        result = result.filter(s => s.availableSeats > 0);
        break;
      case 'today': {
        result = result.filter(s => {
          const d = new Date(s.departureTime);
          return d >= today && d < tomorrow;
        });
        break;
      }
      case 'tomorrow': {
        const dayAfter = new Date(tomorrow);
        dayAfter.setDate(dayAfter.getDate() + 1);
        result = result.filter(s => {
          const d = new Date(s.departureTime);
          return d >= tomorrow && d < dayAfter;
        });
        break;
      }
    }

    this.filteredSchedules = result;
    this.rankedSchedules   = this.rankSchedules(result);
  }

  // ── MAP INIT ─────────────────────────────────────────────
  private initMap(): void {
    this.map = L.map('fleet-map', {
      center: [33.8, 9.5],
      zoom: 6,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 18
    }).addTo(this.map);
  }

  // ── CITY CIRCLE MARKERS ───────────────────────────────────
  private loadCityMarkers(): void {
    if (!this.map || this.cities.length === 0) return;
    if (this.cityCircleMarkers.size > 0) return;

    this.cities.forEach(city => {
      const coords = this.cityCoords[city];
      if (!coords) return;

      const marker = L.circleMarker(coords, this.defaultMarkerOpts()).addTo(this.map);
      marker.bindTooltip(city, { permanent: false, direction: 'top', className: 'fleet-city-label' });
      marker.on('click', () => this.ngZone.run(() => this.onCityMarkerClick(city)));
      this.cityCircleMarkers.set(city, marker);
    });
  }

  private defaultMarkerOpts(): L.CircleMarkerOptions {
    return { radius: 7, color: '#fff', weight: 2, fillColor: '#6366f1', fillOpacity: 0.8 };
  }

  // ── MAP CITY CLICK ────────────────────────────────────────
  onCityMarkerClick(city: string): void {
    if (this.mapSelectionStep === 2) { this.resetMapSelection(); return; }

    if (this.mapSelectionStep === 0) {
      this.mapSelectionStep = 1;
      this.selectedFrom     = city;
      const destinations    = this.getValidDestinationsForOrigin(city);
      this.mapAvailableDestinations = destinations;
      this.filterMarkersForOrigin(destinations);
      this.drawNetworkForOrigin(city, destinations);
      return;
    }

    if (city === this.selectedFrom) return;
    const destMarker = this.cityCircleMarkers.get(city);
    if (!destMarker || !this.map.hasLayer(destMarker)) return;

    this.mapSelectionStep = 2;
    this.selectedTo       = city;
    this.styleMarker(city, '#22c55e', 12, 1);
    this.drawSelectionPolyline();
    this.search();
  }

  private getValidDestinationsForOrigin(origin: string): string[] {
    const destSet   = new Set<string>();
    const originLow = origin.toLowerCase();
    this.allSchedules.forEach(s => {
      if (s.route?.departureCity?.toLowerCase() === originLow && s.route?.arrivalCity) {
        destSet.add(s.route.arrivalCity);
      }
    });
    return Array.from(destSet);
  }

  private filterMarkersForOrigin(destinations: string[]): void {
    const destSet = new Set(destinations);
    this.cityCircleMarkers.forEach((marker, city) => {
      if (city === this.selectedFrom) {
        if (!this.map.hasLayer(marker)) marker.addTo(this.map);
        marker.setStyle({ fillColor: '#7c3aed', fillOpacity: 1, color: '#fff', weight: 2, opacity: 1 });
        marker.setRadius(12);
      } else if (destSet.has(city)) {
        if (!this.map.hasLayer(marker)) marker.addTo(this.map);
        marker.setStyle({ fillColor: '#22c55e', fillOpacity: 0.92, color: '#fff', weight: 2, opacity: 1 });
        marker.setRadius(9);
      } else {
        if (this.map.hasLayer(marker)) this.map.removeLayer(marker);
      }
    });
  }

  private styleMarker(city: string, fillColor: string, radius: number, fillOpacity: number): void {
    const marker = this.cityCircleMarkers.get(city);
    if (!marker) return;
    marker.setStyle({ fillColor, fillOpacity });
    marker.setRadius(radius);
  }

  private resetMarkerStyles(): void {
    this.cityCircleMarkers.forEach(marker => {
      if (!this.map.hasLayer(marker)) marker.addTo(this.map);
      marker.setStyle(this.defaultMarkerOpts());
      marker.setRadius(7);
    });
  }

  private drawSelectionPolyline(): void {
    this.clearSelectionPolyline();
    const o = this.cityCoords[this.selectedFrom];
    const d = this.cityCoords[this.selectedTo];
    if (!o || !d) return;
    this.selectionPolyline = L.polyline([o, d], {
      color: '#7c3aed', weight: 3, dashArray: '8 5', opacity: 0.65
    }).addTo(this.map);
  }

  private clearSelectionPolyline(): void {
    if (this.selectionPolyline) {
      this.map.removeLayer(this.selectionPolyline);
      this.selectionPolyline = null;
    }
  }

  resetMapSelection(): void {
    this.clearSearch();
  }

  // ── NETWORK OVERVIEW ─────────────────────────────────────
  private async drawNetworkOverview(): Promise<void> {
    this.clearNetworkLayers();
    const drawn = new Set<string>();

    for (const route of this.allRoutes) {
      if (!route.departureLat || !route.arrivalLat) continue;
      const key = `${route.departureCity}-${route.arrivalCity}`;
      if (drawn.has(key)) continue;
      drawn.add(key);

      const coords = await this.fetchOsrmCoords(
        route.departureLat, route.departureLng,
        route.arrivalLat,   route.arrivalLng
      );

      const line = L.polyline(coords, {
        color: '#c4b5fd', weight: 2, opacity: 0.5, dashArray: '6 4'
      }).addTo(this.map);

      this.networkLayers.push(line);
    }
  }

  private async drawNetworkForOrigin(origin: string, destinations: string[]): Promise<void> {
    this.clearNetworkLayers();

    for (const dest of destinations) {
      const route = this.allRoutes.find(r =>
        r.departureCity === origin && r.arrivalCity === dest
      );

      let depLat: number, depLng: number, arrLat: number, arrLng: number;
      if (route?.departureLat && route?.arrivalLat) {
        depLat = route.departureLat; depLng = route.departureLng;
        arrLat = route.arrivalLat;   arrLng = route.arrivalLng;
      } else {
        const oC = this.cityCoords[origin];
        const dC = this.cityCoords[dest];
        if (!oC || !dC) continue;
        [depLat, depLng] = oC;
        [arrLat, arrLng] = dC;
      }

      const coords = await this.fetchOsrmCoords(depLat, depLng, arrLat, arrLng);
      const line   = L.polyline(coords, {
        color: '#a78bfa', weight: 2.5, opacity: 0.75, dashArray: '6 4'
      }).addTo(this.map);

      this.networkLayers.push(line);
    }
  }

  private addCityLabel(lat: number, lng: number, city: string): void {
    const icon = L.divIcon({
      className: '',
      html: `<div class="city-label-marker">${city}</div>`,
      iconAnchor: [0, 0]
    });
    const m = L.marker([lat, lng], { icon }).addTo(this.map);
    this.networkLayers.push(m);
  }

  // ── ADVANCED SEARCH (friend's branch) ────────────────────
  search(): void {
    if (!this.selectedFrom || !this.selectedTo) return;

    this.hasSearched = true;
    this.currentPage = 1;

    let results = this.allSchedules.filter(s => {
      const depCity = s.route?.departureCity?.toLowerCase();
      const arrCity = s.route?.arrivalCity?.toLowerCase();
      const matchCities =
        depCity === this.selectedFrom.toLowerCase() &&
        arrCity === this.selectedTo.toLowerCase();

      if (!matchCities) return false;

      if (this.selectedDate) {
        const schedDate = new Date(s.departureTime).toISOString().split('T')[0];
        return schedDate === this.selectedDate;
      }
      return true;
    });

    this.filteredSchedules = results;
    this.rankedSchedules   = this.rankSchedules(results);
    this.drawSearchResults(this.rankedSchedules);

    if (this.mapSelectionStep < 2) {
      this.styleMarker(this.selectedFrom, '#7c3aed', 12, 1);
      this.styleMarker(this.selectedTo,   '#22c55e', 12, 1);
      this.drawSelectionPolyline();
      this.mapSelectionStep = 2;
    }
  }

  clearSearch(): void {
    this.selectedFrom       = '';
    this.selectedTo         = '';
    this.selectedDate       = '';
    this.hasSearched        = false;
    this.searchQuery        = '';
    this.activeFilter       = 'all';
    this.filteredSchedules  = this.allSchedules;
    this.rankedSchedules    = this.rankSchedules(this.allSchedules);
    this.selectedScheduleId = null;
    this.currentPage        = 1;

    this.mapSelectionStep         = 0;
    this.mapAvailableDestinations = [];
    this.destinationsLoading      = false;
    this.clearRouteLayers();
    this.clearSelectionPolyline();
    this.resetMarkerStyles();
    this.drawNetworkOverview();
  }

  get mapHint(): string {
    if (this.mapSelectionStep === 0) return 'Click a city on the map to start';
    if (this.mapSelectionStep === 1) {
      const n = this.mapAvailableDestinations.length;
      return `${this.selectedFrom} — ${n} destination${n !== 1 ? 's' : ''} available`;
    }
    return `${this.selectedFrom} → ${this.selectedTo}`;
  }

  // ── RANKING ───────────────────────────────────────────────
  rankSchedules(schedules: Schedule[]): Schedule[] {
    if (schedules.length === 0) return [];

    const withScores = schedules.map(s => {
      const capacity  = s.bus?.capacity || 1;
      const occupancy = (capacity - s.availableSeats) / capacity;
      const duration  = this.getDurationMinutes(s.departureTime, s.arrivalTime);
      return { s, occupancy, duration };
    });

    const maxDur   = Math.max(...withScores.map(x => x.duration)) || 1;
    const minDur   = Math.min(...withScores.map(x => x.duration));
    const maxPrice = Math.max(...withScores.map(x => x.s.price)) || 1;
    const minPrice = Math.min(...withScores.map(x => x.s.price));

    const scored = withScores.map(x => {
      const normDur   = maxDur !== minDur     ? (x.duration - minDur)     / (maxDur   - minDur)   : 0;
      const normOcc   = x.occupancy;
      const normPrice = maxPrice !== minPrice ? (x.s.price  - minPrice)   / (maxPrice - minPrice) : 0;
      const score     = 0.35 * normDur + 0.40 * normOcc + 0.25 * normPrice;
      return { ...x, score };
    });

    scored.sort((a, b) => a.score - b.score);

    const ranked = scored.map(x => x.s);
    const tagMap = new Map<number, string>();

    if (ranked.length > 0) tagMap.set(ranked[0].id, 'Best overall');

    const fastest = [...scored].sort((a, b) => a.duration - b.duration)[0];
    if (fastest && !tagMap.has(fastest.s.id)) tagMap.set(fastest.s.id, 'Fastest');

    const leastCrowded = [...scored].sort((a, b) => a.occupancy - b.occupancy)[0];
    if (leastCrowded && !tagMap.has(leastCrowded.s.id)) tagMap.set(leastCrowded.s.id, 'Least crowded');

    const bestValue = [...scored].sort((a, b) => {
      const distA = a.s.route?.distanceKm || 1;
      const distB = b.s.route?.distanceKm || 1;
      return (a.s.price / distA) - (b.s.price / distB);
    })[0];
    if (bestValue && !tagMap.has(bestValue.s.id)) tagMap.set(bestValue.s.id, 'Best value');

    ranked.forEach(s => {
      (s as any)._tag   = tagMap.get(s.id) || null;
      (s as any)._score = scored.find(x => x.s.id === s.id)?.score ?? 0;
    });

    return ranked;
  }

  getTag(s: Schedule): string | null { return (s as any)._tag   ?? null; }
  getScore(s: Schedule): number       { return Math.round((1 - ((s as any)._score ?? 0.5)) * 100); }

  // ── DRAW SEARCH RESULTS ON MAP ────────────────────────────
  private async drawSearchResults(schedules: Schedule[]): Promise<void> {
    this.clearRouteLayers();
    this.clearNetworkLayers();

    for (let i = 0; i < schedules.length; i++) {
      const s     = schedules[i];
      const route = s.route as any;
      if (!route?.departureLat || !route?.arrivalLat) continue;

      const color = this.getOccupancyColor(s);
      const isTop = i === 0;

      const coords = await this.fetchOsrmCoords(
        route.departureLat, route.departureLng,
        route.arrivalLat,   route.arrivalLng
      );

      const line = L.polyline(coords, {
        color:     isTop ? color : '#9ca3af',
        weight:    isTop ? 5 : 2.5,
        opacity:   isTop ? 1 : 0.45,
        dashArray: isTop ? undefined : '8 5'
      }).addTo(this.map);

      line.on('click', () => this.highlightSchedule(s.id));

      const pinFractions = [0.50, 0.38, 0.62, 0.28, 0.72, 0.44, 0.56];
      const frac   = pinFractions[i % pinFractions.length];
      const midIdx = Math.max(0, Math.min(coords.length - 1, Math.floor(coords.length * frac)));
      const midPoint = coords[midIdx] as [number, number];
      const pinIcon  = L.divIcon({
        className: '',
        html: `<div class="price-pin ${isTop ? 'pin-active' : ''}" id="pin-${s.id}">${s.price} TND</div>`,
        iconAnchor: [30, 16]
      });

      const pin = L.marker(midPoint, { icon: pinIcon }).addTo(this.map);
      pin.on('click', () => this.highlightSchedule(s.id));

      this.routeLayers.set(s.id, { line, pin });

      if (i === 0) {
        this.addCityLabel(route.departureLat, route.departureLng, route.departureCity);
        this.addCityLabel(route.arrivalLat,   route.arrivalLng,   route.arrivalCity);
        this.selectedScheduleId = s.id;
      }
    }

    if (schedules.length > 0) {
      const r = schedules[0].route as any;
      if (r?.departureLat) {
        this.map.fitBounds([
          [r.departureLat, r.departureLng],
          [r.arrivalLat,   r.arrivalLng]
        ], { padding: [60, 60] });
      }
    }
  }

  highlightSchedule(scheduleId: number): void {
    this.selectedScheduleId = scheduleId;

    this.routeLayers.forEach(({ line }, id) => {
      const isSelected = id === scheduleId;
      const s          = this.rankedSchedules.find(x => x.id === id);
      const color      = s ? this.getOccupancyColor(s) : '#9ca3af';

      line.setStyle({
        color:     isSelected ? color : '#9ca3af',
        weight:    isSelected ? 6 : 2,
        opacity:   isSelected ? 1 : 0.35,
        dashArray: isSelected ? undefined : '8 5'
      } as any);

      const el = document.getElementById(`pin-${id}`);
      if (el) el.classList.toggle('pin-active', isSelected);
    });

    const card = document.getElementById(`card-${scheduleId}`);
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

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

  private clearRouteLayers(): void {
    this.routeLayers.forEach(({ line, pin }) => {
      this.map.removeLayer(line);
      this.map.removeLayer(pin);
    });
    this.routeLayers.clear();
  }

  private clearNetworkLayers(): void {
    this.networkLayers.forEach(l => this.map.removeLayer(l));
    this.networkLayers = [];
  }

  // ── SEAT MAP ─────────────────────────────────────────────
  selectSchedule(schedule: Schedule): void {
    this.selectedSchedule = schedule;
    this.showSeatMap      = true;
    this.selectedSeats    = [];
    this.bookingError     = '';
    this.step             = 'seats';

    // Fetch real booked seats (your branch), fall back to shuffle (friend's branch)
    this.fleetService.getBookedSeats(schedule.id).subscribe({
      next: (bookedSeats: string[]) => this.buildSeatMap(schedule, bookedSeats),
      error: ()                      => this.buildSeatMapFallback(schedule)
    });
  }

  /** Builds seat map from real booked seat labels returned by the backend (your branch). */
  buildSeatMap(schedule: Schedule, bookedSeatLabels: string[]): void {
    const totalSeats = schedule.bus?.capacity || 28;
    const bookedSet  = new Set(bookedSeatLabels);
    const colLabels  = ['A', 'B', 'C', 'D'];
    const numRows    = Math.ceil(totalSeats / 4);
    const seats: Seat[] = [];
    let seatNum = 1;

    for (let row = 0; row < numRows; row++) {
      for (let col = 0; col < 4; col++) {
        if (seatNum > totalSeats) break;
        const label = `${row + 1}${colLabels[col]}`;
        seats.push({
          number:    seatNum,
          label,
          available: !bookedSet.has(label),
          selected:  false,
          row,
          col
        });
        seatNum++;
      }
    }
    this.seatMap = seats;
  }

  /** Fallback: derives availability from availableSeats count via deterministic shuffle (friend's branch). */
  buildSeatMapFallback(schedule: Schedule): void {
    const totalSeats   = schedule.bus?.capacity || 28;
    const available    = schedule.availableSeats;
    const seed         = schedule.id;
    const indices      = Array.from({ length: totalSeats }, (_, i) => i);
    const shuffled     = indices.sort((a, b) => {
      const h = (n: number) => ((n * seed * 2654435761) >>> 0) % totalSeats;
      return h(a) - h(b);
    });
    const availableSet = new Set(shuffled.slice(0, available));
    const colLabels    = ['A', 'B', 'C', 'D'];
    const numRows      = Math.ceil(totalSeats / 4);
    const seats: Seat[] = [];
    let seatNum = 1;

    for (let row = 0; row < numRows; row++) {
      for (let col = 0; col < 4; col++) {
        if (seatNum > totalSeats) break;
        seats.push({
          number:    seatNum,
          label:     `${row + 1}${colLabels[col]}`,
          available: availableSet.has(seatNum - 1),
          selected:  false,
          row,
          col
        });
        seatNum++;
      }
    }
    this.seatMap = seats;
  }

  getSeatRows(): Seat[][] {
    const rows:    Seat[][] = [];
    const numRows = Math.ceil(this.seatMap.length / 4);
    for (let r = 0; r < numRows; r++) {
      rows.push(this.seatMap.filter(s => s.row === r));
    }
    return rows;
  }

  getLeftSeats(row: Seat[]):  Seat[] { return row.filter(s => s.col === 0 || s.col === 1); }
  getRightSeats(row: Seat[]): Seat[] { return row.filter(s => s.col === 2 || s.col === 3); }

  toggleSeat(seat: Seat): void {
    if (!seat.available) return;
    seat.selected      = !seat.selected;
    this.selectedSeats = this.seatMap.filter(s => s.selected);
  }

  closeSeatMap(): void {
    this.showSeatMap      = false;
    this.selectedSchedule = null;
    this.selectedSeats    = [];
    this.bookingError     = '';
    this.step             = 'schedules';
  }

  // ── BOOKING ───────────────────────────────────────────────
  createBooking(): void {
    if (!this.selectedSchedule || this.selectedSeats.length === 0) return;
    this.isBooking    = true;
    this.bookingError = '';

    const bookingRequest: CreateBookingRequest = {
      scheduleId: this.selectedSchedule.id,
      tickets:    this.selectedSeats.map(seat => ({ seatNumber: seat.label }))
    };

    this.bookingService.createBooking(bookingRequest).subscribe({
      next: (res: Booking) => {
        this.isBooking = false;
        this.closeSeatMap();
        this.router.navigate(['/payment', res.id]);
      },
      error: (err: any) => {
        this.isBooking    = false;
        this.bookingError = err.message || 'Booking failed. Please try again.';
      }
    });
  }

  // ── PAGINATION ────────────────────────────────────────────
  get paginatedSchedules(): Schedule[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.rankedSchedules.slice(start, start + this.pageSize);
  }

  get totalPages(): number { return Math.ceil(this.rankedSchedules.length / this.pageSize); }
  get pages(): number[]    { return Array.from({ length: this.totalPages }, (_, i) => i + 1); }

  // ── UTILS ─────────────────────────────────────────────────
  getOccupancyColor(s: Schedule): string {
    const capacity = s.bus?.capacity || 1;
    const rate     = (capacity - s.availableSeats) / capacity;
    if (rate < 0.4)  return '#22c55e';
    if (rate < 0.75) return '#f59e0b';
    return '#ef4444';
  }

  getOccupancyRate(s: Schedule): number {
    const capacity = s.bus?.capacity || 1;
    return Math.round(((capacity - s.availableSeats) / capacity) * 100);
  }

  getAvailabilityClass(schedule: Schedule): string {
    const pct = schedule.availableSeats / (schedule.bus?.capacity || 28);
    if (pct === 0)   return 'full';
    if (pct <= 0.2)  return 'scarce';
    if (pct <= 0.5)  return 'limited';
    return 'available';
  }

  getAvailabilityLabel(s: Schedule): string {
    if (s.availableSeats === 0) return 'Sold out';
    if (s.availableSeats <= 3)  return `Only ${s.availableSeats} left!`;
    if (s.availableSeats <= 8)  return `${s.availableSeats} seats left`;
    return `${s.availableSeats} seats`;
  }

  getDurationMinutes(dep: string, arr: string): number {
    if (!dep || !arr) return 0;
    return Math.floor((new Date(arr).getTime() - new Date(dep).getTime()) / 60000);
  }

  getDuration(dep: string, arr: string): string {
    const m   = this.getDurationMinutes(dep, arr);
    const h   = Math.floor(m / 60);
    const min = m % 60;
    return h > 0 ? `${h}h ${min}m` : `${min}m`;
  }

  formatTime(dateStr: string): string {
    if (!dateStr) return '--:--';
    return new Date(dateStr).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }

  formatDateTime(dateStr: string): string {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleString('en-US', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  get totalCost(): number {
    if (!this.selectedSchedule) return 0;
    return this.selectedSeats.length * this.selectedSchedule.price;
  }

  get selectedSeatLabels(): string {
    return this.selectedSeats.map(s => s.label).join(', ');
  }
}