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
public class SendNotificationRequest {
    private UUID userId;  // if null and targetAllUsers = true, broadcast to all
    private boolean targetAllUsers = false;
    private String title;
    private String message;
    private NotificationType type;
    private NotificationPriority priority = NotificationPriority.MEDIUM;
    private String actionUrl;
}
