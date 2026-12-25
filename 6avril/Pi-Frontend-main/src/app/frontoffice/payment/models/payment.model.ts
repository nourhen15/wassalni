// Payment status enum matching backend
export enum PaymentStatus {
  INITIATED = 'INITIATED',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE'
}

// Payment provider type
export enum PaymentProviderType {
  MOCK = 'MOCK',
  STRIPE = 'STRIPE'
}

// Payment method types
export enum PaymentMethodType {
  CREDIT_CARD = 'CREDIT_CARD',
  DEBIT_CARD = 'DEBIT_CARD'
}

// Card brand types
export enum CardBrand {
  VISA = 'visa',
  MASTERCARD = 'mastercard',
  AMEX = 'amex',
  DISCOVER = 'discover'
}

// Refund status enum (matches backend)
export enum RefundStatus {
  REQUESTED = 'REQUESTED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  FAILED = 'FAILED'
}

// Notification type enum (matches backend)
export enum NotificationType {
  PAYMENT_SUCCESS = 'PAYMENT_SUCCESS',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  REFUND_REQUESTED = 'REFUND_REQUESTED',
  REFUND_APPROVED = 'REFUND_APPROVED',
  REFUND_REJECTED = 'REFUND_REJECTED',
  REFUND_REQUEST_NEW = 'REFUND_REQUEST_NEW',
  ADMIN_ANNOUNCEMENT = 'ADMIN_ANNOUNCEMENT',
  NEW_CONTENT = 'NEW_CONTENT',
  SYSTEM_ALERT = 'SYSTEM_ALERT',
  BOOKING_CONFIRMED = 'BOOKING_CONFIRMED',
  BOOKING_REMINDER = 'BOOKING_REMINDER',
  TICKET_ISSUED = 'TICKET_ISSUED'
}

// Notification priority enum
export enum NotificationPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT'
}

// Model for payment method details
export interface PaymentMethod {
  type: PaymentMethodType;
  lastFour: string;
  brand: CardBrand;
  expiryMonth: number;
  expiryYear: number;
  country?: string;
}

// Model for payment request (sent to backend)
export interface PaymentRequest {
  userId: string;
  userName?: string;
  amount: number;
  paymentMethod: PaymentMethod;
}

// Model for payment response (from backend)
export interface PaymentResponse {
  id: string;
  bookingId: string;
  userId: string;
  userName?: string;
  amount: number;
  currency: string;
  method: PaymentMethodType;
  status: PaymentStatus;
  riskLevel?: string;
  fraudScore?: number;
  provider?: PaymentProviderType;
  providerPaymentId?: string;
  paymentMethod?: PaymentMethod;
  createdAt: string;
  updatedAt?: string;
  refund?: RefundResponse; // Optional refund info if a refund exists
}

// Simplified payment for display
export interface Payment {
  id: string;
  bookingId: string;
  amount: number;
  status: PaymentStatus;
  method: PaymentMethodType;
  provider: PaymentProviderType;
  createdAt: string;
  paymentMethod?: PaymentMethod;
}

// Model for refund request (sent to backend)
export interface RefundRequest {
  reason: string;
}

// Model for refund response (from backend)
export interface RefundResponse {
  id: string;
  paymentId: string;
  amount: number;
  status: RefundStatus;
  reason: string;
  requestedBy: string;
  createdAt: string;
  refundedAt?: string;
}

// Transaction type enum
export enum TransactionType {
  CHARGE = 'CHARGE',
  REFUND = 'REFUND',
  REVERSAL = 'REVERSAL'
}

// Transaction status enum
export enum TransactionStatus {
  SUCCESS = 'SUCCESS',
  FAILURE = 'FAILURE'
}

// Model for transaction response (from backend)
export interface TransactionResponse {
  id: string;
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
  referenceCode: string;
  description: string;
  timestamp: string;
}

// Notification response DTO (matches backend NotificationResponse)
export interface NotificationResponse {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  priority: NotificationPriority;
  relatedEntityType?: string;
  relatedEntityId?: string;
  read: boolean;
  readAt?: string;
  actionUrl?: string;
  createdAt: string;
}
