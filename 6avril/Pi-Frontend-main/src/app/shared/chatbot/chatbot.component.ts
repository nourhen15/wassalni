import { Component, ElementRef, ViewChild, AfterViewChecked } from '@angular/core';
import { GroqService, ChatMessage } from '../services/groq.service';

interface UiMessage extends ChatMessage {
  loading?: boolean;
  error?: boolean;
}

@Component({
  selector: 'app-chatbot',
  templateUrl: './chatbot.component.html',
  styleUrls: ['./chatbot.component.css']
})
export class ChatbotComponent implements AfterViewChecked {

  @ViewChild('messagesEnd') messagesEnd!: ElementRef;

  isOpen     = false;
  isTyping   = false;
  userInput  = '';
  messages: UiMessage[] = [];
  private shouldScroll = false;

  // Suggestions rapides affichées au début
  readonly quickReplies = [
    'Comment annuler mon billet ?',
    'Comment utiliser mon QR code ?',
    'Quels sont vos trajets disponibles ?',
    'Politique de remboursement ?',
  ];

  constructor(private groq: GroqService) {
    // Message de bienvenue
    this.messages.push({
      role: 'assistant',
      content: 'Bonjour ! Je suis Rami, votre assistant PI Transport 🚌\nComment puis-je vous aider aujourd\'hui ?'
    });
  }

  ngAfterViewChecked() {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  toggle() {
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.shouldScroll = true;
      setTimeout(() => this.focusInput(), 300);
    }
  }

  private focusInput() {
    const el = document.querySelector<HTMLTextAreaElement>('.chat-input textarea');
    el?.focus();
  }

  useQuickReply(text: string) {
    this.userInput = text;
    this.send();
  }

  onKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      this.send();
    }
  }

  async send() {
    const text = this.userInput.trim();
    if (!text || this.isTyping) return;

    this.userInput = '';

    // Add user message
    this.messages.push({ role: 'user', content: text });
    this.shouldScroll = true;

    // Add typing placeholder
    const placeholder: UiMessage = { role: 'assistant', content: '', loading: true };
    this.messages.push(placeholder);
    this.isTyping = true;
    this.shouldScroll = true;

    try {
      // History = all messages except the typing placeholder
      const history: ChatMessage[] = this.messages
        .slice(0, -1)
        .filter(m => !m.loading)
        .map(m => ({ role: m.role, content: m.content }));

      const reply = await this.groq.sendMessage(history, text);

      placeholder.content = reply;
      placeholder.loading  = false;
    } catch (err: any) {
      placeholder.content = '⚠️ Une erreur s\'est produite. Veuillez réessayer.';
      placeholder.loading  = false;
      placeholder.error    = true;
      console.error('Groq error:', err);
    }

    this.isTyping     = false;
    this.shouldScroll = true;
  }

  clearChat() {
    this.messages = [{
      role: 'assistant',
      content: 'Bonjour ! Je suis Rami, votre assistant PI Transport 🚌\nComment puis-je vous aider aujourd\'hui ?'
    }];
    this.shouldScroll = true;
  }

  private scrollToBottom() {
    try {
      this.messagesEnd?.nativeElement?.scrollIntoView({ behavior: 'smooth' });
    } catch {}
  }

  get showQuickReplies(): boolean {
    return this.messages.length <= 1;
  }
}