package tn.youssef.paymentservice.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.youssef.paymentservice.dto.AdminRefundResponse;
import tn.youssef.paymentservice.dto.RefundRequest;
import tn.youssef.paymentservice.dto.RefundResponse;
import tn.youssef.paymentservice.service.RefundService;
import java.util.List;
import java.util.UUID;
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1")
public class RefundController {
    private final RefundService refundService;
    @PostMapping("/payments/{paymentId}/refunds")
    public ResponseEntity<RefundResponse> requestRefund(
            @PathVariable UUID paymentId,
            @Valid @RequestBody RefundRequest request) {
        return new ResponseEntity<>(
                refundService.requestRefund(paymentId, request),
                HttpStatus.CREATED);
    }
    @GetMapping("/payments/{paymentId}/refunds")
    public ResponseEntity<List<RefundResponse>> getRefunds(
            @PathVariable UUID paymentId) {
        return ResponseEntity.ok(refundService.getRefundsByPaymentId(paymentId));
    }
    @PutMapping("/refunds/{refundId}/approve")
    public ResponseEntity<RefundResponse> approveRefund(
            @PathVariable UUID refundId,
            @RequestHeader(value = "X-User-Roles", required = false) List<String> roles) {
        if (!isAdmin(roles)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(refundService.approveRefund(refundId));
    }
    @PutMapping("/refunds/{refundId}/reject")
    public ResponseEntity<RefundResponse> rejectRefund(
            @PathVariable UUID refundId,
            @RequestHeader(value = "X-User-Roles", required = false) List<String> roles) {
        if (!isAdmin(roles)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(refundService.rejectRefund(refundId));
    }

    // ── Admin: Get All Refunds ───────────────────────────────────
    @GetMapping("/admin/refunds")
    public ResponseEntity<List<AdminRefundResponse>> getAllRefunds(
            @RequestHeader(value = "X-User-Roles", required = false) List<String> roles) {
        if (!isAdmin(roles)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(refundService.getAllRefunds());
    }

    private boolean isAdmin(List<String> roles) {
        return roles != null && roles.contains("ADMIN");
    }
}
