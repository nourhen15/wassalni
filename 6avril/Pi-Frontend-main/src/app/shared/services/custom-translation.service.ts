import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CustomTranslationService {
  private currentLang = new BehaviorSubject<string>('en');
  currentLang$ = this.currentLang.asObservable();
  
  private translations: any = {};
  private loading = false;

  constructor(private http: HttpClient) {}

  async setLanguage(lang: string) {
    if (this.currentLang.value === lang) return;
    this.currentLang.next(lang);
  }

  translate(key: string): string {
    return key; // No longer used directly for manual lookups
  }

  get currentLanguage(): string {
    return this.currentLang.value;
  }
}
