import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, from } from 'rxjs';
import { map, tap, catchError } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class SmartTranslationService {
  // Local cache to store already translated words/sentences
  private translationCache = new Map<string, string>();
  private readonly CACHE_KEY = 'WASSALNI_TRANSLATIONS';
  
  // MyMemory API URL (Free, no key required for basic usage)
  private readonly MY_MEMORY_API = 'https://api.mymemory.translated.net/get';

  constructor(private http: HttpClient) {
    this.loadCache();
  }

  private loadCache(): void {
    const saved = localStorage.getItem(this.CACHE_KEY);
    if (saved) {
      try {
        const data = JSON.parse(saved);
        Object.keys(data).forEach(key => this.translationCache.set(key, data[key]));
      } catch (e) {
        console.error('Failed to load translation cache', e);
      }
    }
  }

  private saveToCache(): void {
    const data: any = {};
    this.translationCache.forEach((val, key) => data[key] = val);
    localStorage.setItem(this.CACHE_KEY, JSON.stringify(data));
  }

  /**
   * Translates a string using AI/API.
   * Logic: Returns cached value if available, otherwise calls the API.
   */
  translate(text: string, targetLang: string, sourceLang: string = 'en'): Observable<string> {
    if (!text || text.trim() === '') return of('');
    
    // Check if the key looks like a translation key (e.g. SIDEBAR.DASHBOARD)
    // and if so, we might want to strip the prefix or handle it.
    // For now, we assume 'text' is the actual English string or a key.
    
    const cacheKey = `${sourceLang}|${targetLang}|${text}`;
    if (this.translationCache.has(cacheKey)) {
      return of(this.translationCache.get(cacheKey)!);
    }

    // Call MyMemory Free API
    const url = `${this.MY_MEMORY_API}?q=${encodeURIComponent(text)}&langpair=${sourceLang}|${targetLang}`;

    return this.http.get<any>(url).pipe(
      map(response => {
        const translatedText = response?.responseData?.translatedText || text;
        this.translationCache.set(cacheKey, translatedText);
        this.saveToCache();
        return translatedText;
      }),
      catchError(err => {
        console.warn('AI Translation Error:', err);
        return of(text); // Fallback to original text on error
      })
    );
  }

  /**
   * PLACEHOLDER: Integration for Google Cloud Translation
   * To use this, you would need an API Key and change the API URL.
   */
  translateWithGoogle(text: string, targetLang: string): Observable<string> {
    // const GOOGLE_URL = `https://translation.googleapis.com/language/translate/v2?key=YOUR_KEY`;
    // return this.http.post(GOOGLE_URL, { q: text, target: targetLang })...
    return this.translate(text, targetLang);
  }

  /**
   * PLACEHOLDER: Integration for OpenAI
   * Best for high-quality, contextual translation.
   */
  translateWithOpenAI(text: string, targetLang: string): Observable<string> {
    // return this.http.post('https://api.openai.com/v1/chat/completions', ...)
    return this.translate(text, targetLang);
  }

  clearCache(): void {
    this.translationCache.clear();
  }
}
