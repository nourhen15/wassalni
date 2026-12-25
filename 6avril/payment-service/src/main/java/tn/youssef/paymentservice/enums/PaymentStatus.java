package tn.youssef.paymentservice.enums;

public enum PaymentStatus {
    INITIATED,            // Payment created, not yet sent to provider
    PENDING,              // Sent to provider, waiting for confirmation
    PROCESSING,           // Provider is actively processing
    COMPLETED,            // Successfully charged
    FAILED,               // Provider rejected or error occurred
    PARTIALLY_REFUNDED,   // One or more tickets cancelled, booking still active
    REFUNDED,             // Full refund completed (whole booking cancelled)
    CANCELLED,            // Cancelled before processing
    EXPIRED               // Timed out without processing
}