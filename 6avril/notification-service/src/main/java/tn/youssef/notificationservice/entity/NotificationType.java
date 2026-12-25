package tn.youssef.notificationservice.entity;

public enum NotificationType {
    PAYMENT_SUCCESS,          // User: Payment completed
    PAYMENT_FAILED,           // User: Payment failed
    REFUND_REQUESTED,         // User: Refund requested (confirmation)
    REFUND_APPROVED,          // User: Refund approved
    REFUND_REJECTED,          // User: Refund rejected
    REFUND_REQUEST_NEW,       // Admin: New refund request to review
    ADMIN_ANNOUNCEMENT,       // Admin: Broadcast message (e.g., "chatbot deployed")
    NEW_CONTENT,              // Admin: New blog/content published
    SYSTEM_ALERT,             // System: Maintenance, updates
    BOOKING_CONFIRMED,        // User: Booking confirmed
    BOOKING_REMINDER,         // User: Upcoming trip reminder
    TICKET_ISSUED             // User: Ticket generated
}
