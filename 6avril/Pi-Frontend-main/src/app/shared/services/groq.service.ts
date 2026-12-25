import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

@Injectable({ providedIn: 'root' })
export class GroqService {

  // ── Colle ta clé Groq ici OU dans environment.ts ─────────────
  private readonly API_KEY = environment.groqApiKey ?? '_PAR_TA_CLE';
  private readonly API_URL = 'https://api.groq.com/openai/v1/chat/completions';
  private readonly MODEL   = 'llama-3.3-70b-versatile';   // gratuit, très capable

  private readonly SYSTEM_PROMPT = `Tu es Rami, l'assistant virtuel de PI Transport, une compagnie de bus tunisienne.
Tu réponds en français par défaut, mais tu t'adaptes à la langue de l'utilisateur (arabe, anglais, français).
Tu es chaleureux, concis et professionnel.

Contexte PI Transport :
- Réseau de bus inter-villes en Tunisie (Tunis, Sfax, Sousse, Bizerte, Gabès, Monastir, etc.)
- Réservation en ligne sur le site, avec billets e-ticket et QR code
- Annulation jusqu'à X heures avant le départ (délai personnalisé par l'IA selon le profil)
- Paiement en ligne par carte bancaire
- Support disponible 7j/7

Tu peux aider avec :
- Informations sur les trajets et horaires
- Processus de réservation et paiement
- Politique d'annulation et remboursement
- Utilisation du billet QR (comment scanner, quoi montrer au chauffeur)
- Questions générales sur la compagnie

Tu ne peux PAS :
- Accéder aux réservations spécifiques d'un utilisateur (dis-leur de consulter "Mes réservations")
- Traiter des remboursements directement
- Modifier des réservations existantes

Si la question sort de ton domaine, redirige gentiment vers le support : support@pitransport.tn
Réponds toujours en 1-3 phrases max sauf si une explication détaillée est vraiment nécessaire.`;

  async sendMessage(history: ChatMessage[], userMessage: string): Promise<string> {
    const messages = [
      { role: 'system', content: this.SYSTEM_PROMPT },
      ...history.map(m => ({ role: m.role, content: m.content })),
      { role: 'user', content: userMessage }
    ];

    const response = await fetch(this.API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.API_KEY}`
      },
      body: JSON.stringify({
        model:       this.MODEL,
        messages,
        max_tokens:  512,
        temperature: 0.7,
        stream:      false
      })
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err?.error?.message ?? `Groq API error ${response.status}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content?.trim() ?? 'Désolé, je n\'ai pas pu répondre.';
  }
}