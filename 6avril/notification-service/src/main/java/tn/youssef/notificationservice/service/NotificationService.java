package tn.youssef.notificationservice.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.youssef.notificationservice.dto.NotificationEvent;
import tn.youssef.notificationservice.dto.NotificationResponse;
import tn.youssef.notificationservice.dto.SendNotificationRequest;
import tn.youssef.notificationservice.entity.Notification;
import tn.youssef.notificationservice.entity.NotificationPriority;
import tn.youssef.notificationservice.entity.NotificationType;
import tn.youssef.notificationservice.feign.UserDTO;
import tn.youssef.notificationservice.feign.UserServiceClient;
import tn.youssef.notificationservice.repository.NotificationRepository;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final KafkaTemplate<String, NotificationEvent> kafkaTemplate;
    private final ObjectMapper objectMapper;
    private final UserServiceClient userServiceClient;

    private static final String NOTIFICATIONS_TOPIC = "notifications";
    private static final int PAGE_SIZE = 50;

    // ── Public API Methods ──────────────────────────────────────

    /**
     * Get notifications for a user with pagination
     */
    public Page<NotificationResponse> getNotifications(UUID userId, int page, int size, boolean unreadOnly) {
        Pageable pageable = PageRequest.of(page, size != 0 ? size : PAGE_SIZE, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Notification> notifications;

        if (unreadOnly) {
            notifications = notificationRepository.findByUserIdAndReadOrderByCreatedAtDesc(userId, false, pageable);
        } else {
            notifications = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        }

        return notifications.map(this::mapToResponse);
    }

    /**
     * Get unread count for a user
     */
    public long getUnreadCount(UUID userId) {
        return notificationRepository.countByUserIdAndReadFalse(userId);
    }

    /**
     * Mark a specific notification as read
     */
    @Transactional
    public boolean markAsRead(UUID notificationId, UUID userId) {
        int rows = notificationRepository.markAsRead(notificationId, userId);
        return rows > 0;
    }

    /**
     * Mark all notifications as read for a user
     */
    @Transactional
    public int markAllAsRead(UUID userId) {
        return notificationRepository.markAllAsRead(userId);
    }

    /**
     * Delete a notification
     */
    @Transactional
    public void deleteNotification(UUID notificationId, UUID userId) {
        Notification notification = notificationRepository.findByUserIdAndId(userId, notificationId);
        if (notification != null) {
            notificationRepository.delete(notification);
        }
    }

    // ── Admin Methods ───────────────────────────────────────────

    /**
     * Send a notification from admin to user(s)
     */
    @Transactional
    public void sendAdminNotification(SendNotificationRequest request) {
        List<UUID> targetUserIds = new ArrayList<>();

        if (request.isTargetAllUsers()) {
            // Fetch all users from user-service via Feign
            try {
                List<UserDTO> users = userServiceClient.getAllUsers();
                targetUserIds = users.stream()
                        .map(UserDTO::getId)
                        .collect(Collectors.toList());
            } catch (Exception e) {
                log.error("Failed to fetch users from user-service", e);
                throw new RuntimeException("Could not fetch user list for broadcast", e);
            }
        } else if (request.getUserId() != null) {
            targetUserIds.add(request.getUserId());
        } else {
            throw new IllegalArgumentException("Either userId or targetAllUsers must be specified");
        }

        if (targetUserIds.isEmpty()) {
            log.warn("No target users specified for notification");
            return;
        }

        targetUserIds.forEach(userId -> {
            Notification notification = Notification.builder()
                    .userId(userId)
                    .title(request.getTitle())
                    .message(request.getMessage())
                    .type(request.getType() != null ? request.getType() : NotificationType.ADMIN_ANNOUNCEMENT)
                    .priority(request.getPriority() != null ? request.getPriority() : NotificationPriority.MEDIUM)
                    .actionUrl(request.getActionUrl())
                    .read(false)
                    .createdAt(LocalDateTime.now())
                    .build();

            notification = notificationRepository.save(notification);

            // Emit Kafka event for real-time processing
            emitNotificationCreatedEvent(notification);
        });

        log.info("Admin sent notification(s) to {} users", targetUserIds.size());
    }

    // ── Event Producers (called by other services) ───────────────

    /**
     * Emit a notification event to Kafka.
     * This method is public so other services can call it via Feign or Kafka producer directly.
     */
    public void emitNotificationEvent(NotificationEvent event) {
        try {
            String key = event.getPayload().getUserId().toString();
            kafkaTemplate.send(NOTIFICATIONS_TOPIC, key, event);
            log.debug("Emitted notification event to Kafka: {}", event.getEventId());
        } catch (Exception e) {
            log.error("Failed to emit notification event: {}", event.getEventId(), e);
            throw e;
        }
    }

    /**
     * Helper: Create and emit notification event from a Notification entity
     */
    private void emitNotificationCreatedEvent(Notification notification) {
        try {
            NotificationEvent event = NotificationEvent.builder()
                    .eventId(java.util.UUID.randomUUID().toString())
                    .eventType("NOTIFICATION_CREATED")
                    .timestamp(LocalDateTime.now())
                    .payload(NotificationEvent.NotificationPayload.builder()
                            .notificationId(notification.getId())
                            .userId(notification.getUserId())
                            .title(notification.getTitle())
                            .message(notification.getMessage())
                            .type(notification.getType())
                            .priority(notification.getPriority())
                            .relatedEntityType(notification.getRelatedEntityType())
                            .relatedEntityId(notification.getRelatedEntityId())
                            .actionUrl(notification.getActionUrl())
                            .build())
                    .build();

            emitNotificationEvent(event);
        } catch (Exception e) {
            log.error("Failed to create notification event for notification: {}", notification.getId(), e);
        }
    }

    // ── Private Helpers ──────────────────────────────────────────

    private NotificationResponse mapToResponse(Notification notification) {
        return NotificationResponse.builder()
                .id(notification.getId())
                .userId(notification.getUserId())
                .title(notification.getTitle())
                .message(notification.getMessage())
                .type(notification.getType())
                .priority(notification.getPriority())
                .relatedEntityType(notification.getRelatedEntityType())
                .relatedEntityId(notification.getRelatedEntityId())
                .read(notification.isRead())
                .readAt(notification.getReadAt())
                .actionUrl(notification.getActionUrl())
                .createdAt(notification.getCreatedAt())
                .build();
    }
}
