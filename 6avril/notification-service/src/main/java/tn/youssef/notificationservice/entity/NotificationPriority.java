package tn.youssef.notificationservice.entity;

public enum NotificationPriority {
    LOW,      // Marketing, content updates
    MEDIUM,   // Standard notifications (payment success)
    HIGH,     // Refund responses, booking confirmations
    URGENT    // System alerts, security issues
}
