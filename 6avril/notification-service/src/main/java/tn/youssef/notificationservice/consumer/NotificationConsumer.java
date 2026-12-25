package tn.youssef.notificationservice.consumer;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import tn.youssef.notificationservice.dto.NotificationEvent;
import tn.youssef.notificationservice.entity.Notification;
import tn.youssef.notificationservice.entity.NotificationPriority;
import tn.youssef.notificationservice.entity.NotificationType;
import tn.youssef.notificationservice.service.NotificationService;

import java.time.LocalDateTime;
import java.util.UUID;

@Component
@RequiredArgsConstructor
@Slf4j
public class NotificationConsumer {

    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;

    @KafkaListener(topics = "notifications", groupId = "notification-service")
    public void handleNotificationEvent(String message) {
        try {
            NotificationEvent event = objectMapper.readValue(message, NotificationEvent.class);

            if ("NOTIFICATION_CREATED".equals(event.getEventType())) {
                NotificationEvent.NotificationPayload payload = event.getPayload();

                // Create and save notification
                Notification notification = Notification.builder()
                        .id(payload.getNotificationId() != null ? payload.getNotificationId() : UUID.randomUUID())
                        .userId(payload.getUserId())
                        .title(payload.getTitle())
                        .message(payload.getMessage())
                        .type(payload.getType() != null ? payload.getType() : NotificationType.SYSTEM_ALERT)
                        .priority(payload.getPriority() != null ? payload.getPriority() : NotificationPriority.MEDIUM)
                        .relatedEntityType(payload.getRelatedEntityType())
                        .relatedEntityId(payload.getRelatedEntityId())
                        .actionUrl(payload.getActionUrl())
                        .read(false)
                        .createdAt(event.getTimestamp() != null ? LocalDateTime.parse(event.getTimestamp().toString()) : LocalDateTime.now())
                        .build();

                // We don't save here because the sending service already saved.
                // This consumer is mainly for real-time push or audit logging.
                // But we can save if the event came from external system.
                // For now, just log it.
                log.info("Received notification event for user: {}, type: {}",
                        payload.getUserId(), payload.getType());

                // Optionally: Save if not already exists (deduplication check needed)
                // Or use this for WebSocket push only
            }

        } catch (Exception e) {
            log.error("Failed to process notification event: {}", message, e);
        }
    }
}
