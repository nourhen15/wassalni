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
public class NotificationResponse {
    private UUID id;
    private UUID userId;
    private String title;
    private String message;
    private NotificationType type;
    private NotificationPriority priority;
    private String relatedEntityType;
    private UUID relatedEntityId;
    private boolean read;
    private LocalDateTime readAt;
    private String actionUrl;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime createdAt;
}
