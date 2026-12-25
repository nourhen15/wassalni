package tn.youssef.notificationservice.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.youssef.notificationservice.dto.NotificationResponse;
import tn.youssef.notificationservice.dto.SendNotificationRequest;
import tn.youssef.notificationservice.service.NotificationService;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    // ── User Endpoints ──────────────────────────────────────────

    /**
     * Get my notifications
     * GET /api/v1/notifications?unread=true&page=0&size=20
     * Header: X-User-Id (set by API gateway)
     */
    @GetMapping
    public ResponseEntity<org.springframework.data.domain.Page<NotificationResponse>> getMyNotifications(
            @RequestParam(value = "unread", defaultValue = "false") boolean unreadOnly,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "0") int size,
            @RequestHeader("X-User-Id") UUID userId) {

        var notifications = notificationService.getNotifications(userId, page, size, unreadOnly);
        return ResponseEntity.ok(notifications);
    }

    /**
     * Get unread count
     * GET /api/v1/notifications/count/unread
     * Header: X-User-Id
     */
    @GetMapping("/count/unread")
    public ResponseEntity<Long> getUnreadCount(@RequestHeader("X-User-Id") UUID userId) {
        long count = notificationService.getUnreadCount(userId);
        return ResponseEntity.ok(count);
    }

    /**
     * Mark notification as read
     * PUT /api/v1/notifications/{id}/read
     * Header: X-User-Id
     */
    @PutMapping("/{id}/read")
    public ResponseEntity<Void> markAsRead(
            @PathVariable UUID id,
            @RequestHeader("X-User-Id") UUID userId) {

        boolean success = notificationService.markAsRead(id, userId);
        return success ? ResponseEntity.ok().build() : ResponseEntity.notFound().build();
    }

    /**
     * Mark all as read
     * PUT /api/v1/notifications/read/all
     * Header: X-User-Id
     */
    @PutMapping("/read/all")
    public ResponseEntity<Integer> markAllAsRead(@RequestHeader("X-User-Id") UUID userId) {
        int count = notificationService.markAllAsRead(userId);
        return ResponseEntity.ok(count);
    }

    /**
     * Delete notification
     * DELETE /api/v1/notifications/{id}
     * Header: X-User-Id
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNotification(
            @PathVariable UUID id,
            @RequestHeader("X-User-Id") UUID userId) {

        notificationService.deleteNotification(id, userId);
        return ResponseEntity.noContent().build();
    }

    // ── Admin Endpoints ─────────────────────────────────────────

    /**
     * Admin: Send notification to user(s)
     * POST /api/v1/admin/notifications/send
     * Requires ADMIN role (checked by API gateway or locally)
     * Header: X-User-Id (admin who sends), X-User-Roles
     */
    @PostMapping("/admin/send")
    public ResponseEntity<Void> sendNotification(
            @Valid @RequestBody SendNotificationRequest request,
            @RequestHeader(value = "X-User-Roles", required = false) java.util.List<String> roles) {

        if (!isAdmin(roles)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        notificationService.sendAdminNotification(request);
        return ResponseEntity.ok().build();
    }

    private boolean isAdmin(java.util.List<String> roles) {
        return roles != null && roles.contains("ADMIN");
    }
}
