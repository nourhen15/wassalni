// Booking status enum
export enum BookingStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  CANCELLED = 'CANCELLED',
  PAYMENT_FAILED = 'PAYMENT_FAILED'
}

// Ticket model (part of booking)
export interface Ticket {
  id: string;
  seatNumber: string;
  qrCode: string;
  status: TicketStatus;
  issuedAt: string;
}

export enum TicketStatus {
  ISSUED = 'ISSUED',
  CANCELLED = 'CANCELLED',
  USED = 'USED'
}

// Simplified booking model for payment page
export interface Booking {
  id: string;
  userId: string;
  routeId: number;
  busId: number;
  scheduleId: number;
  totalPrice: number;
  status: BookingStatus;
  createdAt: string;
  tickets: Ticket[];
  // Additional display fields (not from backend, for UI)
  company?: string;
  busType?: string;
  departure?: string;
  arrival?: string;
}
