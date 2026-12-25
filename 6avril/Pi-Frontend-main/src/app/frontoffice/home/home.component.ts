import { Component, OnInit, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FleetService } from '../fleet/services/fleet.service';
import { Schedule } from '../fleet/models/schedule.model';
import { User } from '../../shared/services/auth.service';


interface SearchForm { from: string; to: string; date: string; tripType: 'one-way' | 'round-trip'; }

interface Benefit { icon: string; title: string; description: string; }

interface Stat { value: string; label: string; }

interface PopularRoute { from: string; to: string; trips: number; occupancy: number; score: number; }

interface ScoredSchedule extends Schedule {
  score?: number;
  badges?: string[];
  occupancyRate?: number;
  onTimeProbability?: number;
  reliabilityLabel?: string;
  reliabilityColor?: string;
  reliabilityTip?: string;
}

export interface WeatherData {
  city: string;
  temp: number;
  feels_like: number;
  description: string;
  icon: string;
  humidity: number;
  wind_speed: number;
  condition: 'sunny' | 'cloudy' | 'rainy' | 'stormy' | 'snowy' | 'foggy' | 'windy' | 'partly-cloudy';
}

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit {

  schedules: Schedule[] = [];
  filteredSchedules: ScoredSchedule[] = [];
  popularRoutes: PopularRoute[] = [];
  isSearching = false;
  scrolled = false;

  // Weather
  weather: WeatherData | null = null;
  weatherLoading = true;
  weatherError = false;
  private readonly WEATHER_API_KEY = '888f98585bb006282aa0ee0508e38a70';
  private readonly DEFAULT_CITY = 'Tunis';

  searchForm: SearchForm = { from: '', to: '', date: '', tripType: 'one-way' };

  constructor(
    private fleetService: FleetService,
    private router: Router,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.loadSchedules();
    this.loadWeather();
    setTimeout(() => this.checkVisibility(), 150);
  }

  @HostListener('window:scroll')
  onScroll() {
    this.scrolled = window.scrollY > 60;
    this.checkVisibility();
  }

  // ════════════════════════════════════════════════════════════════════════════════════
  // WEATHER
  // ════════════════════════════════════════════════════════════════════════════════════

  loadWeather(city?: string): void {
    this.weatherLoading = true;
    this.weatherError = false;
    const targetCity = city || this.DEFAULT_CITY;

    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(targetCity)},TN&appid=${this.WEATHER_API_KEY}&units=metric&lang=fr`;

    this.http.get<any>(url).subscribe({
      next: (data) => {
        const conditionId = data.weather[0].id;
        this.weather = {
          city: data.name,
          temp: Math.round(data.main.temp),
          feels_like: Math.round(data.main.feels_like),
          description: data.weather[0].description,
          icon: data.weather[0].icon,
          humidity: data.main.humidity,
          wind_speed: Math.round(data.wind.speed),
          condition: this.mapCondition(conditionId)
        };
        this.weatherLoading = false;
      },
      error: () => {
        this.weatherError = true;
        this.weatherLoading = false;
        this.weather = this.getMockWeather(targetCity);
      }
    });
  }

  loadWeatherForCity(city: string): void {
    this.loadWeather(city);
  }

  private mapCondition(id: number): WeatherData['condition'] {
    if (id >= 200 && id < 300) return 'stormy';
    if (id >= 300 && id < 600) return 'rainy';
    if (id >= 600 && id < 700) return 'snowy';
    if (id >= 700 && id < 800) return 'foggy';
    if (id === 800) return 'sunny';
    if (id === 801 || id === 802) return 'partly-cloudy';
    if (id >= 803) return 'cloudy';
    return 'sunny';
  }

  private getMockWeather(city: string): WeatherData {
    return {
      city,
      temp: 24,
      feels_like: 22,
      description: 'ciel dégagé',
      icon: '01d',
      humidity: 58,
      wind_speed: 12,
      condition: 'sunny'
    };
  }

  getWeatherIcon(condition: string): string {
    const icons: Record<string, string> = {
      'sunny': '☀️',
      'partly-cloudy': '⛅',
      'cloudy': '☁️',
      'rainy': '🌧️',
      'stormy': '⛈️',
      'snowy': '❄️',
      'foggy': '🌫️',
      'windy': '💨'
    };
    return icons[condition] || '🌤️';
  }

  getTravelTip(condition: string): string {
    const tips: Record<string, string> = {
      'sunny': 'Beau temps pour voyager — pensez à vous hydrater !',
      'partly-cloudy': 'Conditions agréables pour la route.',
      'cloudy': 'Temps nuageux, confort assuré en bus.',
      'rainy': 'Pluie prévue — prévoyez un imperméable.',
      'stormy': 'Orage possible, suivez les alertes.',
      'snowy': 'Neige signalée — vérifiez les horaires.',
      'foggy': 'Brouillard — les départs peuvent être retardés.',
      'windy': 'Vent fort — le voyage reste confortable.'
    };
    return tips[condition] || 'Bon voyage !';
  }

  // ════════════════════════════════════════════════════════════════════════════════════
  // SCHEDULES
  // ════════════════════════════════════════════════════════════════════════════════════

  loadSchedules() {
    this.fleetService.getSchedules().subscribe({
      next: (data) => {
        this.schedules = data;
        this.calculatePopularRoutes();
        this.onSearch();
      },
      error: (err) => console.error('Error loading schedules:', err)
    });
  }

  // ════════════════════════════════════════════════════════════════════════════════════
  // SEARCH FUNCTIONALITY
  // ════════════════════════════════════════════════════════════════════════════════════

  onSearch() {
    this.isSearching = true;
    const q = this.searchForm;

    if (q.from) this.loadWeatherForCity(q.from);

    setTimeout(() => {
      let filtered = this.schedules.filter(s => {
        const fromMatch = !q.from || s.route?.departureCity?.toLowerCase().includes(q.from.toLowerCase());
        const toMatch   = !q.to   || s.route?.arrivalCity?.toLowerCase().includes(q.to.toLowerCase());
        const dateMatch = !q.date  || s.departureTime?.startsWith(q.date);
        return fromMatch && toMatch && dateMatch;
      });

      const scored: ScoredSchedule[] = this.scoreTrips(filtered);
      this.filteredSchedules = scored.slice(0, 6);
      this.isSearching = false;

      if (q.from || q.to || q.date) {
        document.getElementById('routes-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 350);
  }

  onBookRoute(schedule: Schedule) {
    this.router.navigate(['/booking'], {
      queryParams: {
        from: this.searchForm.from,
        to: this.searchForm.to,
        date: this.searchForm.date,
        tripType: this.searchForm.tripType
      }
    });
  }

  // ════════════════════════════════════════════════════════════════════════════════════
  // SMART TRIP SCORING
  // ════════════════════════════════════════════════════════════════════════════════════

  private scoreTrips(trips: Schedule[]): ScoredSchedule[] {
    if (trips.length === 0) return [];

    const durations = trips.map(t => this.getDurationMs(t.departureTime, t.arrivalTime));
    const maxDuration = Math.max(...durations);
    const prices = trips.map(t => t.price);
    const maxPrice = Math.max(...prices);

    const scored: ScoredSchedule[] = trips.map(trip => {
      const duration = this.getDurationMs(trip.departureTime, trip.arrivalTime);
      const occupancy = this.getOccupancyRate(trip);

      const normalizedDuration = duration / maxDuration;
      const normalizedPrice = trip.price / maxPrice;

      const score =
        0.4 * normalizedDuration +
        0.3 * normalizedPrice +
        0.3 * occupancy;

      const punctuality = this.predictPunctuality(trip, occupancy);

      return {
        ...trip,
        score,
        occupancyRate: occupancy,
        badges: [],
        ...punctuality
      };
    });

    this.assignBadges(scored);
    return scored.sort((a, b) => (a.score || 0) - (b.score || 0));
  }

  private predictPunctuality(trip: Schedule, occupancy: number): {
    onTimeProbability: number;
    reliabilityLabel: string;
    reliabilityColor: string;
    reliabilityTip: string;
  } {
    const hour = trip.departureTime ? new Date(trip.departureTime).getHours() : 12;
    const durationHours = this.getDurationMs(trip.departureTime, trip.arrivalTime) / 3600000;
    const day = trip.departureTime ? new Date(trip.departureTime).getDay() : 1;

    const isRushHour = (hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19);
    const isWeekend = day === 0 || day === 6;

    let p = 0.90;
    if (isRushHour)      p -= 0.15;
    if (isWeekend)       p += 0.05;
    if (occupancy > 0.8) p -= 0.10;
    if (durationHours > 3) p -= 0.08;
    p = Math.max(0.45, Math.min(0.98, p));

    if (p >= 0.85) {
      return { onTimeProbability: p, reliabilityLabel: 'On Time', reliabilityColor: 'green', reliabilityTip: 'High probability of departing on time' };
    } else if (p >= 0.70) {
      return { onTimeProbability: p, reliabilityLabel: 'Usually On Time', reliabilityColor: 'yellow', reliabilityTip: 'Slight delay risk due to traffic or high demand' };
    } else {
      return { onTimeProbability: p, reliabilityLabel: 'Delay Risk', reliabilityColor: 'red', reliabilityTip: 'Higher chance of delay — rush hour or overcrowded' };
    }
  }

  private getDurationMs(dep: string, arr: string): number {
    if (!dep || !arr) return 0;
    return new Date(arr).getTime() - new Date(dep).getTime();
  }

  private getOccupancyRate(trip: Schedule): number {
    const cap = trip.bus?.capacity || 28;
    const booked = cap - (trip.availableSeats || 0);
    return Math.max(0, Math.min(1, booked / cap));
  }

  private assignBadges(scored: ScoredSchedule[]): void {
    if (scored.length === 0) return;

    const sortedByScore    = [...scored].sort((a, b) => (a.score || 0) - (b.score || 0));
    const sortedByDuration = [...scored].sort((a, b) =>
      this.getDurationMs(a.departureTime, a.arrivalTime) -
      this.getDurationMs(b.departureTime, b.arrivalTime)
    );
    const sortedByPrice     = [...scored].sort((a, b) => a.price - b.price);
    const sortedByOccupancy = [...scored].sort((a, b) => (a.occupancyRate || 0) - (b.occupancyRate || 0));

    if (sortedByScore[0])    sortedByScore[0].badges!.push('Best Choice');
    if (sortedByDuration[0]) sortedByDuration[0].badges!.push('Fastest');
    if (sortedByPrice[0])    sortedByPrice[0].badges!.push('Cheapest');
    if (sortedByOccupancy[0]) sortedByOccupancy[0].badges!.push('Least Crowded');
  }

  // ════════════════════════════════════════════════════════════════════════════════════
  // POPULAR ROUTES
  // ════════════════════════════════════════════════════════════════════════════════════

  private calculatePopularRoutes(): void {
    if (this.schedules.length === 0) return;

    const routeMap = new Map<string, { trips: Schedule[], key: string }>();

    this.schedules.forEach(trip => {
      const key = `${trip.route?.departureCity}→${trip.route?.arrivalCity}`;
      if (!routeMap.has(key)) routeMap.set(key, { trips: [], key });
      routeMap.get(key)!.trips.push(trip);
    });

    const routes: PopularRoute[] = Array.from(routeMap.values()).map(route => {
      const avgOccupancy = route.trips.reduce((sum, t) => sum + this.getOccupancyRate(t), 0) / route.trips.length;
      const popularity = route.trips.length + (avgOccupancy * 10);
      return {
        from: route.trips[0].route?.departureCity || '',
        to: route.trips[0].route?.arrivalCity || '',
        trips: route.trips.length,
        occupancy: avgOccupancy,
        score: popularity
      };
    });

    this.popularRoutes = routes.sort((a, b) => b.score - a.score).slice(0, 5);
  }

  selectPopularRoute(route: PopularRoute): void {
    this.searchForm.from = route.from;
    this.searchForm.to = route.to;
    this.searchForm.date = '';
    this.onSearch();
  }

  // ════════════════════════════════════════════════════════════════════════════════════
  // HELPERS
  // ════════════════════════════════════════════════════════════════════════════════════

  checkVisibility() {
    document.querySelectorAll('.reveal').forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight - 80) el.classList.add('visible');
    });
  }

  formatTime(d: string): string {
    if (!d) return '--:--';
    return new Date(d).toLocaleTimeString('fr-TN', { hour: '2-digit', minute: '2-digit' });
  }

  formatDate(d: string): string {
    if (!d) return '';
    return new Date(d).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  getDuration(dep: string, arr: string): string {
    if (!dep || !arr) return '--';
    const diff = new Date(arr).getTime() - new Date(dep).getTime();
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    return h > 0 ? `${h}h ${m > 0 ? m + 'm' : ''}` : `${m}m`;
  }

  getAvailabilityPct(s: Schedule): number {
    const cap = s.bus?.capacity || 28;
    return Math.min(100, Math.round((s.availableSeats / cap) * 100));
  }

  getBadgeClass(badge: string): string {
    return 'badge-' + badge.toLowerCase().replace(/\s+/g, '-');
  }

  benefits: Benefit[] = [
    { icon: 'shield',  title: 'Safe & Certified',  description: 'All vehicles are regularly inspected and our drivers professionally certified for your peace of mind.' },
    { icon: 'clock',   title: 'Punctual Service',   description: 'We track every departure in real time. On-time performance is at the core of our promise to you.' },
    { icon: 'ticket',  title: 'Instant Booking',    description: 'Reserve your seat in seconds, receive your e-ticket immediately and travel without paperwork.' },
    { icon: 'headset', title: '24/7 Support',        description: 'Our support team is always reachable — by chat, phone or email — any time of day or night.' }
  ];

  stats: Stat[] = [
    { value: '500K+', label: 'Happy Travelers' },
    { value: '120+',  label: 'Routes Covered'  },
    { value: '98%',   label: 'On-Time Rate'    },
    { value: '4.9★',  label: 'Average Rating'  }
  ];
}