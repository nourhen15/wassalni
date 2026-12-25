import { Pipe, PipeTransform, ChangeDetectorRef, OnDestroy } from '@angular/core';
import { SmartTranslationService } from '../services/smart-translation.service';
import { CustomTranslationService } from '../services/custom-translation.service';
import { Subscription } from 'rxjs';

@Pipe({
  name: 'translate',
  pure: false // Necessary to react to language changes and async updates
})
export class TranslatePipe implements PipeTransform, OnDestroy {
  private lastValue: string = '';
  private lastKey: string = '';
  private lastLang: string = '';
  private sub: Subscription | null = null;

  constructor(
    private smartService: SmartTranslationService,
    private translationService: CustomTranslationService,
    private cd: ChangeDetectorRef
  ) {}

  transform(key: string): string {
    if (!key) return '';
    
    const currentLang = this.translationService.currentLanguage;

    // If English, return as is
    if (currentLang === 'en') {
      return key;
    }

    // Only re-translate if text or language changed
    if (key !== this.lastKey || currentLang !== this.lastLang) {
      this.lastKey = key;
      this.lastLang = currentLang;

      if (this.sub) this.sub.unsubscribe();

      this.sub = this.smartService.translate(key, currentLang).subscribe(val => {
        this.lastValue = val;
        this.cd.markForCheck();
      });
    }

    return this.lastValue || key;
  }

  ngOnDestroy(): void {
    if (this.sub) this.sub.unsubscribe();
  }
}
