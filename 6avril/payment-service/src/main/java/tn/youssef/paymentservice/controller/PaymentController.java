package tn.youssef.paymentservice.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.youssef.paymentservice.dto.*;
import tn.youssef.paymentservice.entity.Payment;
import tn.youssef.paymentservice.enums.PaymentStatus;
import tn.youssef.paymentservice.exception.InvalidPaymentStateException;
import tn.youssef.paymentservice.service.PaymentService;
import tn.youssef.paymentservice.service.RefundService;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
public class PaymentController {
    private final PaymentService paymentService;
    private final RefundService refundService;

    @PostMapping
    public ResponseEntity<PaymentResponse> createPayment(
            @Valid @RequestBody PaymentRequest request) {
        PaymentResponse response = paymentService.createPayment(request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }
    @GetMapping
    public ResponseEntity<List<PaymentResponse>> getAllPayments(
            @RequestHeader(value = "X-User-Roles", required = false) List<String> roles) {
        if (!isAdmin(roles)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(paymentService.getAllPayments());
    }

    @GetMapping("/user/me")
    public ResponseEntity<List<PaymentResponse>> getMyPayments(
            @RequestHeader("X-User-Id") UUID userId) {
        return ResponseEntity.ok(paymentService.getPaymentsByUserId(userId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PaymentResponse> getPaymentById(
            @PathVariable UUID id,
            @RequestHeader(value = "X-User-Roles", required = false) List<String> roles) {
        if (!isAdmin(roles)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(paymentService.getPaymentById(id));
    }
    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<List<PaymentResponse>> getPaymentsByBookingId(
            @PathVariable UUID bookingId) {
        return ResponseEntity.ok(paymentService.getPaymentsByBookingId(bookingId));
    }

    @PostMapping("/booking/{bookingId}/pay")
    public ResponseEntity<PaymentResponse> payForBooking(
            @PathVariable UUID bookingId,
            @RequestBody PaymentRequest request) {
        request.setBookingId(bookingId);
        PaymentResponse response = paymentService.createAndProcessPayment(request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping("/booking/{bookingId}/status")
    public ResponseEntity<PaymentResponse> getPaymentStatusByBookingId(
            @PathVariable UUID bookingId) {
        return ResponseEntity.ok(paymentService.getLatestPaymentByBookingId(bookingId));
    }

    @PostMapping("/booking/{bookingId}/refund")
    public ResponseEntity<RefundResponse> refundByBookingId(
            @PathVariable UUID bookingId,
            @RequestBody RefundRequest request) {
        // get the latest payment for this booking first
        Payment payment = paymentService.getLatestPaymentEntityByBookingId(bookingId);
        return new ResponseEntity<>(
                refundService.requestRefund(payment.getId(), request),
                HttpStatus.CREATED);
    }

    // ── User: Request Refund for Payment ──────────────────────
    @PostMapping("/{paymentId}/refund")
    public ResponseEntity<RefundResponse> requestRefund(
            @PathVariable UUID paymentId,
            @Valid @RequestBody RefundRequest request,
            @RequestHeader("X-User-Id") UUID userId) {
        // Validate payment ownership and status
        Payment payment = paymentService.getPaymentByIdAndUserId(paymentId, userId);
        if (payment.getStatus() != PaymentStatus.COMPLETED) {
            throw new InvalidPaymentStateException("Only completed payments can be refunded");
        }
        // Check for existing pending refund
        if (refundService.hasPendingRefund(paymentId)) {
            throw new InvalidPaymentStateException("A refund request is already pending");
        }
        // Set requestedBy from authenticated user
        request.setRequestedBy(userId.toString());
        return ResponseEntity.ok(refundService.requestRefund(paymentId, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePayment(
            @PathVariable UUID id,
            @RequestHeader(value = "X-User-Roles", required = false) List<String> roles) {
        if (!isAdmin(roles)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        paymentService.deletePayment(id);
        return ResponseEntity.noContent().build();
    }
    @GetMapping("/{id}/transactions")
    public ResponseEntity<List<TransactionResponse>> getTransactions(
            @PathVariable UUID id,
            @RequestHeader(value = "X-User-Roles", required = false) List<String> roles) {
        if (!isAdmin(roles)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(paymentService.getTransactionsByPaymentId(id));
    }

    private boolean isAdmin(List<String> roles) {
        return roles != null && roles.contains("ADMIN");
    }
}
