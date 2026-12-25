package tn.youssef.notificationservice.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.*;
import tn.youssef.notificationservice.entity.NotificationPriority;
import tn.youssef.notificationservice.entity.NotificationType;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationEvent {
    private String eventId;
    private String eventType;  // "NOTIFICATION_CREATED"
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'")
    private LocalDateTime timestamp;
    private NotificationPayload payload;

    // Nested payload class
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class NotificationPayload {
        private UUID notificationId;
        private UUID userId;
        private String title;
        private String message;
        private NotificationType type;
        private NotificationPriority priority;
        private String relatedEntityType;
        private UUID relatedEntityId;
        private String actionUrl;
    }
}
