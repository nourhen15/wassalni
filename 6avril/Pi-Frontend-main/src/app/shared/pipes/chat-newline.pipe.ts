import { Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/**
 * Pipe: chatNewline
 * Converts \n in chat messages to <br> tags safely.
 * Usage in template: {{ msg.content | chatNewline }}
 *
 * Add to your module declarations:
 *   declarations: [ChatNewlinePipe, ...]
 */
@Pipe({ name: 'chatNewline' })
export class ChatNewlinePipe implements PipeTransform {
  constructor(private sanitizer: DomSanitizer) {}

  transform(value: string): SafeHtml {
    if (!value) return '';
    const escaped = value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br>');
    return this.sanitizer.bypassSecurityTrustHtml(escaped);
  }
}