import { Component, OnInit, OnDestroy, AfterViewInit, NgZone } from '@angular/core';
import { FleetService } from '../../services/fleet.service';
import { Router } from '@angular/router';
import * as L from 'leaflet';

export interface RouteRecommendation {
  scheduleId: number;
  routeId: number;
  departureCity: string;
  arrivalCity: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  occupancyRate: number;
  availableSeats: number;
  totalCapacity: number;
  price: number;
  score: number;
  tag: string | null;
  departureLat: number;
  departureLng: number;
  arrivalLat: number;
  arrivalLng: number;
}

@Component({
  selector: 'app-route-map',
  templateUrl: './route-map.component.html',
  styleUrls: ['./route-map.component.css']
})
export class RouteMapComponent implements OnInit, AfterViewInit, OnDestroy {

  private map!: L.Map;
  private layers: L.Layer[] = [];

  // Known Tunisian city coordinates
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

  private cityMarkers = new Map<string, L.CircleMarker>();
  private polylineLayer: L.Polyline | null = null;

  recommendations: RouteRecommendation[] = [];
  selectedResult: RouteRecommendation | null = null;

  cities: string[] = [];
  selectedFrom = '';
  selectedTo = '';
  loading = false;
  searched = false;
  errorMsg = '';

  // Map interaction state
  originCity = '';
  destinationCity = '';
  /** 0 = no selection, 1 = origin chosen, 2 = both chosen */
  selectionStep = 0;
  mapHint = 'Click a city on the map to begin';
  availableDestinations: string[] = [];
  destinationsLoading = false;

  constructor(
    private fleetService: FleetService,
    private router: Router,
    private ngZone: NgZone
  ) {}

  ngOnInit(): void {
    this.fleetService.getRoutes().subscribe({
      next: (routes: any[]) => {
        const citySet = new Set<string>();
        routes.forEach(r => {
          if (r.departureCity) citySet.add(r.departureCity);
          if (r.arrivalCity)   citySet.add(r.arrivalCity);
        });
        this.cities = Array.from(citySet).sort();
        this.loadCityMarkers();
      }
    });
  }

  ngAfterViewInit(): void {
    this.initMap();
    // Cities may have already loaded before the map was ready — add markers now.
    this.loadCityMarkers();
  }

  // ─── Map init ────────────────────────────────────────────────────────────────

  private initMap(): void {
    this.map = L.map('recommendation-map', {
      center: [33.8, 9.5],
      zoom: 6,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 18
    }).addTo(this.map);
  }

  // ─── City markers ─────────────────────────────────────────────────────────

  private loadCityMarkers(): void {
    if (!this.map) return;

    this.cities.forEach(city => {
      const coords = this.cityCoords[city];
      if (!coords) return;

      const marker = L.circleMarker(coords, this.defaultMarkerOpts()).addTo(this.map);
      marker.bindTooltip(city, { permanent: false, direction: 'top', className: 'city-label' });
      marker.on('click', () => this.ngZone.run(() => this.onCityMarkerClick(city)));
      this.cityMarkers.set(city, marker);
    });
  }

  private defaultMarkerOpts(): L.CircleMarkerOptions {
    return { radius: 8, color: '#fff', weight: 2, fillColor: '#6366f1', fillOpacity: 0.85 };
  }

  // ─── Selection logic ──────────────────────────────────────────────────────

  onCityMarkerClick(city: string): void {
    // Step 2 or third click → reset everything
    if (this.selectionStep === 2) {
      this.resetMapSelection();
      return;
    }

    // Step 0 → select origin
    if (this.selectionStep === 0) {
      this.originCity   = city;
      this.selectionStep = 1;
      this.selectedFrom  = city;

      this.styleMarker(city, '#7c3aed', 12, 1);

      this.mapHint = 'Loading destinations…';
      this.destinationsLoading = true;
      this.fleetService.getDestinationsFrom(city).subscribe({
        next: (destinations: string[]) => {
          this.destinationsLoading = false;
          this.availableDestinations = destinations;
          this.filterMarkersForOrigin(destinations);
          this.mapHint = destinations.length > 0
            ? 'Now click your destination city'
            : 'No routes available from ' + city;
        },
        error: () => {
          this.destinationsLoading = false;
          this.mapHint = 'Could not load destinations';
        }
      });
      return;
    }

    // Step 1 → select destination
    if (city === this.originCity) return; // ignore clicking same city

    this.destinationCity = city;
    this.selectionStep   = 2;
    this.selectedTo      = city;

    this.styleMarker(city, '#22c55e', 12, 1);
    this.drawPolylineBetweenCities();

    this.mapHint = 'Searching for routes…';
    this.search();
  }

  private filterMarkersForOrigin(destinations: string[]): void {
    const keep = new Set([this.originCity, ...destinations]);

    this.cityMarkers.forEach((marker, city) => {
      if (keep.has(city)) {
        if (!this.map.hasLayer(marker)) marker.addTo(this.map);
        if (city !== this.originCity) {
          this.styleMarker(city, '#22c55e', 8, 0.75);
        }
      } else {
        if (this.map.hasLayer(marker)) this.map.removeLayer(marker);
      }
    });
  }

  private drawPolylineBetweenCities(): void {
    if (this.polylineLayer) {
      this.map.removeLayer(this.polylineLayer);
      this.polylineLayer = null;
    }

    const o = this.cityCoords[this.originCity];
    const d = this.cityCoords[this.destinationCity];
    if (!o || !d) return;

    this.polylineLayer = L.polyline([o, d], {
      color: '#7c3aed',
      weight: 3,
      dashArray: '8 5',
      opacity: 0.8
    }).addTo(this.map);

    this.map.fitBounds(L.latLngBounds([o, d]), { padding: [70, 70] });
  }

  resetMapSelection(): void {
    this.cityMarkers.forEach((marker) => {
      if (!this.map.hasLayer(marker)) marker.addTo(this.map);
      marker.setStyle({ fillColor: '#6366f1', fillOpacity: 0.85 });
      marker.setRadius(8);
    });

    if (this.polylineLayer) {
      this.map.removeLayer(this.polylineLayer);
      this.polylineLayer = null;
    }

    this.clearLayers();
    this.originCity            = '';
    this.destinationCity       = '';
    this.selectionStep         = 0;
    this.availableDestinations = [];
    this.destinationsLoading   = false;
    this.recommendations     = [];
    this.searched            = false;
    this.errorMsg            = '';
    this.selectedResult      = null;
    this.selectedFrom        = '';
    this.selectedTo          = '';
    this.loading             = false;
    this.mapHint             = 'Click a city on the map to begin';

    this.map.setView([33.8, 9.5], 6);
  }

  private styleMarker(city: string, fillColor: string, radius: number, fillOpacity: number): void {
    const marker = this.cityMarkers.get(city);
    if (!marker) return;
    marker.setStyle({ fillColor, fillOpacity });
    marker.setRadius(radius);
  }

  // ─── Dropdown form search ────────────────────────────────────────────────

  search(): void {
    if (!this.selectedFrom || !this.selectedTo) return;
    if (this.selectedFrom === this.selectedTo) {
      this.errorMsg = 'Origin and destination cannot be the same.';
      return;
    }

    this.loading      = true;
    this.errorMsg     = '';
    this.searched     = false;
    this.selectedResult = null;
    this.clearLayers();
    this.recommendations = [];

    this.fleetService.getRecommendations(this.selectedFrom, this.selectedTo).subscribe({
      next: (data: RouteRecommendation[]) => {
        this.recommendations = data;
        this.loading  = false;
        this.searched = true;
        this.mapHint  = data.length > 0
          ? `${data.length} route${data.length !== 1 ? 's' : ''} found — click a card to highlight`
          : 'No routes found for this trip';
        if (data.length > 0) {
          this.renderRoutes(data).then(() => { this.selectedResult = data[0]; });
        }
      },
      error: () => {
        this.loading  = false;
        this.searched = true;
        this.mapHint  = 'Error loading routes';
        this.errorMsg = 'Could not fetch recommendations. Is the backend running?';
      }
    });
  }

  // ─── Route rendering ─────────────────────────────────────────────────────

  private async renderRoutes(routes: RouteRecommendation[]): Promise<void> {
    const allPoints: L.LatLngExpression[] = [];

    for (let i = 0; i < routes.length; i++) {
      const r     = routes[i];
      const color = this.getOccupancyColor(this.getOccupancyRate(r));
      const isTop = i === 0;

      let coords: L.LatLngExpression[] = [
        [r.departureLat, r.departureLng],
        [r.arrivalLat,   r.arrivalLng]
      ];

      try {
        const osrmUrl =
          `https://router.project-osrm.org/route/v1/driving/` +
          `${r.departureLng},${r.departureLat};${r.arrivalLng},${r.arrivalLat}` +
          `?overview=full&geometries=geojson`;

        const res  = await fetch(osrmUrl);
        const data = await res.json();

        if (data.routes && data.routes.length > 0) {
          coords = data.routes[0].geometry.coordinates.map(
            (c: [number, number]) => [c[1], c[0]] as L.LatLngExpression
          );
        }
      } catch { /* fall back to straight line */ }

      const line = L.polyline(coords, {
        color,
        weight:    isTop ? 6 : 3,
        opacity:   isTop ? 1 : 0.55,
        dashArray: isTop ? undefined : '8 6'
      }).addTo(this.map);

      line.bindTooltip(this.buildTooltip(r, i), { sticky: true, className: 'route-tooltip' });
      line.on('click', () => this.selectResult(r));

      const depMarker = L.circleMarker(
        [r.departureLat, r.departureLng],
        { radius: isTop ? 9 : 6, color: '#fff', weight: 2, fillColor: color, fillOpacity: 1 }
      ).addTo(this.map);
      depMarker.on('click', () => this.ngZone.run(() => this.selectResult(r)));

      const arrMarker = L.circleMarker(
        [r.arrivalLat, r.arrivalLng],
        { radius: isTop ? 9 : 6, color: '#fff', weight: 2, fillColor: color, fillOpacity: 1 }
      ).addTo(this.map);
      arrMarker.on('click', () => this.ngZone.run(() => this.selectResult(r)));

      this.layers.push(line, depMarker, arrMarker);
      allPoints.push(...coords);
    }

    if (allPoints.length > 0) {
      this.map.fitBounds(L.latLngBounds(allPoints), { padding: [50, 50] });
    }
  }

  private buildTooltip(r: RouteRecommendation, _index: number): string {
    const rate      = this.getOccupancyRate(r);
    const pct       = Math.round(rate * 100);
    const tag       = r.tag ? `<span class="tt-tag">${r.tag}</span>` : '';
    const seatsLabel = r.availableSeats === 0 ? 'Fully booked' : `${r.availableSeats} seats left`;
    return `
      <div class="tt-body">
        ${tag}
        <div class="tt-route">${r.departureCity} → ${r.arrivalCity}</div>
        <div class="tt-meta">${r.durationMinutes} min &nbsp;·&nbsp; ${pct}% full &nbsp;·&nbsp; ${seatsLabel}</div>
        <div class="tt-price">${r.price} TND / seat</div>
      </div>`;
  }

  selectResult(r: RouteRecommendation): void {
    this.selectedResult = r;
  }

  bookSelected(): void {
    if (!this.selectedResult) return;
    this.router.navigate(['/fleet'], {
      queryParams: { scheduleId: this.selectedResult.scheduleId }
    });
  }

  private clearLayers(): void {
    this.layers.forEach(l => this.map.removeLayer(l));
    this.layers = [];
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  getOccupancyRate(r: RouteRecommendation): number {
    if (!r.totalCapacity || r.totalCapacity === 0) return 1;
    return 1 - (r.availableSeats / r.totalCapacity);
  }

  getOccupancyColor(rate: number): string {
    if (rate >= 0.75) return '#ef4444';
    if (rate >= 0.4)  return '#f59e0b';
    return '#22c55e';
  }

  getOccupancyLabel(rate: number): string {
    const pct = Math.round(rate * 100);
    if (rate >= 1)    return 'Fully booked';
    if (rate >= 0.75) return `${pct}% full — almost full`;
    if (rate >= 0.4)  return `${pct}% full — filling up`;
    return `${pct}% full — comfortable`;
  }

  formatTime(dateStr: string): string {
    if (!dateStr) return '--:--';
    return new Date(dateStr).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }

  ngOnDestroy(): void {
    if (this.map) this.map.remove();
  }
}
