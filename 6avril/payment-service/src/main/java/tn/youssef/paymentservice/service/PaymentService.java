package tn.youssef.paymentservice.service;

import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.youssef.paymentservice.dto.PaymentMethodResponse;
import tn.youssef.paymentservice.dto.PaymentRequest;
import tn.youssef.paymentservice.dto.PaymentResponse;
import tn.youssef.paymentservice.dto.RefundResponse;
import tn.youssef.paymentservice.dto.TransactionResponse;
import tn.youssef.paymentservice.entity.Payment;
import tn.youssef.paymentservice.entity.PaymentMethod;
import tn.youssef.paymentservice.entity.Refund;
import tn.youssef.paymentservice.entity.Transaction;
import tn.youssef.paymentservice.enums.*;
import tn.youssef.paymentservice.exception.InvalidPaymentStateException;
import tn.youssef.paymentservice.exception.PaymentNotFoundException;
import tn.youssef.paymentservice.provider.PaymentProvider;
import tn.youssef.paymentservice.provider.PaymentResult;
import tn.youssef.paymentservice.provider.StripePaymentProvider;
import tn.youssef.paymentservice.repository.PaymentMethodRepository;
import tn.youssef.paymentservice.repository.PaymentRepository;
import tn.youssef.paymentservice.repository.RefundRepository;
import tn.youssef.paymentservice.repository.TransactionRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PaymentService {
    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final PaymentRepository paymentRepository;
    private final TransactionRepository transactionRepository;
    private final PaymentMethodRepository paymentMethodRepository;
    private final PaymentProvider paymentProvider;
    private final RefundRepository refundRepository;

    private PaymentProviderType getActiveProviderType() {
        if (paymentProvider instanceof StripePaymentProvider) {
            return PaymentProviderType.STRIPE;
        }
        return PaymentProviderType.MOCK;
    }
    // ── Create ──────────────────────────────────────────────
    @Transactional
    public PaymentResponse createPayment(PaymentRequest request) {
        // ── Idempotency check ────────────────────────────────────
        Optional<Payment> existing = paymentRepository
                .findTopByBookingIdOrderByCreatedAtDesc(request.getBookingId());

        if (existing.isPresent()) {
            PaymentStatus status = existing.get().getStatus();
            if (status == PaymentStatus.COMPLETED ||
                    status == PaymentStatus.PROCESSING ||
                    status == PaymentStatus.INITIATED) {
                log.warn("Duplicate payment attempt blocked for bookingId={}, existingStatus={}",
                        request.getBookingId(), status);
                return mapToResponse(existing.get());
            }
        }
        // 1. Save the payment method
        PaymentMethod paymentMethod = PaymentMethod.builder()
                .type(request.getPaymentMethod().getType().toUpperCase())
                .lastFour(request.getPaymentMethod().getLastFour())
                .brand(request.getPaymentMethod().getBrand())
                .expiryMonth(request.getPaymentMethod().getExpiryMonth())
                .expiryYear(request.getPaymentMethod().getExpiryYear())
                .country(request.getPaymentMethod().getCountry())
                .build();
        paymentMethod = paymentMethodRepository.save(paymentMethod);

        // 2. Call provider to create payment intent
        PaymentResult intentResult = paymentProvider.createPaymentIntent(
                request.getAmount(), "TND",
                "Payment for booking " + request.getBookingId());

        // 3. Build the payment with provider info
        Payment payment = Payment.builder()
                .bookingId(request.getBookingId())
                .userId(request.getUserId())
                .amount(request.getAmount())
                .currency("TND")
                .method(PaymentMethodType.valueOf(
                        request.getPaymentMethod().getType().toUpperCase()))
                .status(PaymentStatus.INITIATED)
                .riskLevel(RiskLevel.LOW)
                .paymentMethod(paymentMethod)
                .provider(getActiveProviderType())              // ← NEW
                .providerPaymentId(intentResult.getProviderTransactionId())  // ← NEW
                .build();

        payment = paymentRepository.save(payment);
        log.info("Payment created: id={}, providerTxId={}, card=****{}",
                payment.getId(), payment.getProviderPaymentId(),
                paymentMethod.getLastFour());

        // 4. Create initial transaction
        Transaction transaction = Transaction.builder()
                .payment(payment)
                .type(TransactionType.CHARGE)
                .amount(request.getAmount())
                .status(TransactionStatus.SUCCESS)
                .referenceCode(intentResult.getProviderTransactionId())
                .description("Payment intent created for booking " + request.getBookingId())
                .build();
        transactionRepository.save(transaction);

        return mapToResponse(payment);
    }

    // ── Create and Process ──────────────────────────────────
    public PaymentResponse createAndProcessPayment(PaymentRequest request) {
        PaymentResponse created = createPayment(request);
        return processPayment(created.getId());
    }

    // ── Read ────────────────────────────────────────────────
    public PaymentResponse getPaymentById(UUID id) {
        Payment payment = findPaymentOrThrow(id);
        return mapToResponse(payment);
    }

    public Payment getPaymentByIdAndUserId(UUID paymentId, UUID userId) {
        Payment payment = findPaymentOrThrow(paymentId);
        if (!payment.getUserId().equals(userId)) {
            throw new PaymentNotFoundException(paymentId); // Hide existence
        }
        return payment;
    }

    public List<PaymentResponse> getPaymentsByBookingId(UUID bookingId) {
        return paymentRepository.findByBookingIdAndDeletedFalse(bookingId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public List<PaymentResponse> getPaymentsByUserId(UUID userId) {
        List<Payment> payments = paymentRepository.findByUserIdAndDeletedFalse(userId);
        // Sort by created date descending (newest first)
        payments.sort((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()));

        // Collect all payment IDs
        List<UUID> paymentIds = payments.stream()
                .map(Payment::getId)
                .collect(Collectors.toList());

        // Fetch all refunds for these payments in one query
        List<Refund> refunds = !paymentIds.isEmpty()
                ? refundRepository.findByPaymentIdIn(paymentIds)
                : List.of();

        // Map refunds by payment ID (assuming at most one refund per payment)
        Map<UUID, Refund> refundMap = refunds.stream()
                .collect(Collectors.toMap(Refund::getPaymentId, r -> r));

        // Build responses with refund info if present
        return payments.stream()
                .map(payment -> {
                    PaymentResponse response = mapToResponse(payment);
                    Refund refund = refundMap.get(payment.getId());
                    if (refund != null) {
                        response.setRefund(mapRefundToResponse(refund));
                    }
                    return response;
                })
                .collect(Collectors.toList());
    }

    public PaymentResponse getLatestPaymentByBookingId(UUID bookingId) {
        return paymentRepository
                .findTopByBookingIdOrderByCreatedAtDesc(bookingId)
                .map(this::mapToResponse)
                .orElseThrow(() -> new PaymentNotFoundException(
                        "No payment found for booking: " + bookingId));
    }
    public List<PaymentResponse> getAllPayments() {
        return paymentRepository.findByDeletedFalse()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }
    // ── Process ─────────────────────────────────────────────
    @Transactional
    public PaymentResponse processPayment(UUID id) {

        Payment payment = findPaymentOrThrow(id);

        if (payment.getStatus() != PaymentStatus.INITIATED
                && payment.getStatus() != PaymentStatus.PENDING) {
            throw new InvalidPaymentStateException(
                    "Cannot process payment — current status: " + payment.getStatus());
        }

        payment.setStatus(PaymentStatus.PROCESSING);
        log.info("Processing payment: id={}, providerTxId={}",
                id, payment.getProviderPaymentId());

        // Call provider to confirm
        PaymentResult result = paymentProvider.confirmPayment(
                payment.getProviderPaymentId());

        payment.setStatus(result.isSuccess()
                ? PaymentStatus.COMPLETED : PaymentStatus.FAILED);
        paymentRepository.save(payment);

        Transaction transaction = Transaction.builder()
                .payment(payment)
                .type(TransactionType.CHARGE)
                .amount(payment.getAmount())
                .status(result.isSuccess()
                        ? TransactionStatus.SUCCESS : TransactionStatus.FAILURE)
                .referenceCode(UUID.randomUUID().toString())
                .description(result.getMessage())
                .build();
        transactionRepository.save(transaction);

        log.info("Payment {} — id={}, message={}",
                result.isSuccess() ? "COMPLETED" : "FAILED", id, result.getMessage());
        return mapToResponse(payment);
    }

    // ── Refund ──────────────────────────────────────────────
    @Transactional
    public PaymentResponse refundByBookingId(UUID bookingId) {
        Payment payment = paymentRepository
                .findTopByBookingIdOrderByCreatedAtDesc(bookingId)
                .orElseThrow(() -> new PaymentNotFoundException(
                        "No payment found for booking: " + bookingId));
        
        if (payment.getStatus() != PaymentStatus.COMPLETED) {
            throw new InvalidPaymentStateException(
                    "Only completed payments can be refunded. Current status: " + payment.getStatus());
        }

        payment.setStatus(PaymentStatus.REFUNDED);
        paymentRepository.save(payment);

        Transaction transaction = Transaction.builder()
                .payment(payment)
                .type(TransactionType.REFUND)
                .amount(payment.getAmount())
                .status(TransactionStatus.SUCCESS)
                .referenceCode(UUID.randomUUID().toString())
                .description("Refund for booking " + bookingId)
                .build();
        transactionRepository.save(transaction);

        log.info("Payment refunded: id={}, bookingId={}", payment.getId(), bookingId);
        return mapToResponse(payment);
    }

    // ── Soft Delete ─────────────────────────────────────────
    public void deletePayment(UUID id) {
        Payment payment = findPaymentOrThrow(id);
        payment.setDeleted(true);
        payment.setDeletedAt(LocalDateTime.now());
        paymentRepository.save(payment);
        log.info("Payment soft-deleted: id={}", id);
    }
    // ── Transaction History ─────────────────────────────────
    public List<TransactionResponse> getTransactionsByPaymentId(UUID paymentId) {
        findPaymentOrThrow(paymentId);
        return transactionRepository.findByPaymentId(paymentId)
                .stream()
                .map(this::mapToTransactionResponse)
                .collect(Collectors.toList());
    }
    // ── Private Helpers ─────────────────────────────────────
    private Payment findPaymentOrThrow(UUID id) {
        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new PaymentNotFoundException(id));
        if (payment.isDeleted()) {
            throw new PaymentNotFoundException(id);
        }
        return payment;
    }
    private PaymentResponse mapToResponse(Payment payment) {
        PaymentMethodResponse pmResponse = null;
        if (payment.getPaymentMethod() != null) {
            PaymentMethod pm = payment.getPaymentMethod();
            pmResponse = PaymentMethodResponse.builder()
                    .id(pm.getId())
                    .type(pm.getType())
                    .lastFour(pm.getLastFour())
                    .brand(pm.getBrand())
                    .expiryMonth(pm.getExpiryMonth())
                    .expiryYear(pm.getExpiryYear())
                    .country(pm.getCountry())
                    .build();
        }
        return PaymentResponse.builder()
                .id(payment.getId())
                .bookingId(payment.getBookingId())
                .userId(payment.getUserId())
                .amount(payment.getAmount())
                .currency(payment.getCurrency())
                .method(payment.getMethod())
                .status(payment.getStatus())
                .riskLevel(payment.getRiskLevel())
                .fraudScore(payment.getFraudScore())
                .provider(payment.getProvider())                 // ← NEW
                .providerPaymentId(payment.getProviderPaymentId()) // ← NEW
                .paymentMethod(pmResponse)           // ← NEW
                .createdAt(payment.getCreatedAt())
                .updatedAt(payment.getUpdatedAt())
                .build();
    }
    private TransactionResponse mapToTransactionResponse(Transaction transaction) {
        return TransactionResponse.builder()
                .id(transaction.getId())
                .type(transaction.getType())
                .amount(transaction.getAmount())
                .status(transaction.getStatus())
                .referenceCode(transaction.getReferenceCode())
                .description(transaction.getDescription())
                .timestamp(transaction.getTimestamp())
                .build();
    }

    // Helper: Map Refund entity to RefundResponse DTO
    private RefundResponse mapRefundToResponse(Refund refund) {
        return RefundResponse.builder()
                .id(refund.getId())
                .paymentId(refund.getPaymentId())
                .amount(refund.getAmount())
                .status(refund.getStatus())
                .reason(refund.getReason())
                .requestedBy(refund.getRequestedBy())
                .createdAt(refund.getCreatedAt())
                .refundedAt(refund.getRefundedAt())
                .build();
    }
    public Payment getLatestPaymentEntityByBookingId(UUID bookingId) {
        return paymentRepository
                .findTopByBookingIdOrderByCreatedAtDesc(bookingId)
                .orElseThrow(() -> new PaymentNotFoundException(
                        "No payment found for booking: " + bookingId));
    }
}
