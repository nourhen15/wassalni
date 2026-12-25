import { ReclamationType, ReclamationStatus, ReclamationPriority } from './enums';

export interface Reclamation {
  id?: string;        // ✅ UUID, pas number
  userId?: string;
  bookingId?: string;
  title?: string;
  description: string;
  type: ReclamationType;
  status?: ReclamationStatus;
  priority?: ReclamationPriority;  // ✅ optionnel, le backend l'assigne
  imageUrl?: string;
  createdAt?: string;
}

export interface ReclamationDTO {
  userId?: string;
  bookingId?: string;
  title?: string;
  description: string;
  type: ReclamationType;
  priority?: ReclamationPriority;
}