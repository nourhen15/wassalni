import { Injectable, PLATFORM_ID, Inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Title } from '@angular/platform-browser';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs';
import { CustomTranslationService } from './custom-translation.service';
import { environment } from '../../../environments/environment';

export interface AppSetting {
  id: number;
  appName: string;
  logoUrl?: string;
  faviconUrl?: string;
  defaultLanguage: string;
  timeZone: string;
  dateFormat: string;
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  themeMode: 'LIGHT' | 'DARK';
}

@Injectable({
  providedIn: 'root'
})
export class ConfigService {
  private settingsSubject = new BehaviorSubject<AppSetting | null>({
    id: 1,
    appName: 'Wassalni',
    defaultLanguage: 'en',
    timeZone: 'UTC',
    dateFormat: 'dd/MM/yyyy',
    primaryColor: '#4f46e5',
    secondaryColor: '#818cf8',
    fontFamily: 'Plus Jakarta Sans',
    themeMode: 'LIGHT'
  });
  settings$ = this.settingsSubject.asObservable();

  constructor(
    private http: HttpClient,
    private titleService: Title,
    @Inject(PLATFORM_ID) private platformId: Object,
    private translationService: CustomTranslationService
  ) {}

  async loadConfig(): Promise<void> {
    try {
      const settings = await firstValueFrom(
        this.http.get<AppSetting>(`${environment.apiBaseUrl}/api/v1/settings`)
      );
      this.applySettings(settings);
    } catch (error) {
      console.error('Failed to load app settings', error);
    }
  }

  applySettings(settings: AppSetting): void {
    this.settingsSubject.next(settings);
    
    if (!isPlatformBrowser(this.platformId)) return;

    // Apply App Name to Title
    this.titleService.setTitle(settings.appName);

    // Apply Colors & Fonts to :root
    const root = document.documentElement;
    root.style.setProperty('--primary-color', settings.primaryColor);
    root.style.setProperty('--primary-500', settings.primaryColor);
    root.style.setProperty('--accent-color', settings.secondaryColor);
    
    // Convert hex to RGB
    const rgb = this.hexToRgb(settings.secondaryColor);
    if (rgb) root.style.setProperty('--accent-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);

    root.style.setProperty('--font-family-base', `'${settings.fontFamily}', sans-serif`);
    document.body.style.fontFamily = `'${settings.fontFamily}', -apple-system, BlinkMacSystemFont, sans-serif`;

    // Apply Localization
    root.setAttribute('lang', settings.defaultLanguage);
    root.setAttribute('dir', settings.defaultLanguage === 'ar' ? 'rtl' : 'ltr');
    this.translationService.setLanguage(settings.defaultLanguage);
    
    // Global Date Format
    (window as any).APP_DATE_FORMAT = settings.dateFormat;

    // Apply Theme Mode
    if (settings.themeMode === 'DARK') {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }

    // Dynamic Favicon
    if (settings.faviconUrl) {
      const link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
      if (link) link.href = settings.faviconUrl;
    }
  }

  private hexToRgb(hex: string) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null;
  }

  updateSettings(settings: AppSetting): Observable<AppSetting> {
    return this.http.put<AppSetting>(`${environment.apiBaseUrl}/api/v1/settings`, settings);
  }

  get currentSettings(): AppSetting | null {
    return this.settingsSubject.value;
  }
}
