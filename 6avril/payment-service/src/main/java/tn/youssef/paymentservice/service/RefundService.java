package tn.youssef.paymentservice.service;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.youssef.paymentservice.dto.AdminRefundResponse;
import tn.youssef.paymentservice.dto.RefundRequest;
import tn.youssef.paymentservice.dto.RefundResponse;
import tn.youssef.paymentservice.entity.Payment;
import tn.youssef.paymentservice.entity.Refund;
import tn.youssef.paymentservice.entity.Transaction;
import tn.youssef.paymentservice.enums.PaymentStatus;
import tn.youssef.paymentservice.enums.RefundStatus;
import tn.youssef.paymentservice.enums.TransactionStatus;
import tn.youssef.paymentservice.enums.TransactionType;
import tn.youssef.paymentservice.exception.InvalidPaymentStateException;
import tn.youssef.paymentservice.exception.PaymentNotFoundException;
import tn.youssef.paymentservice.exception.RefundNotFoundException;
import tn.youssef.paymentservice.provider.PaymentProvider;
import tn.youssef.paymentservice.provider.PaymentResult;
import tn.youssef.paymentservice.repository.PaymentRepository;
import tn.youssef.paymentservice.repository.RefundRepository;
import tn.youssef.paymentservice.repository.TransactionRepository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RefundService {

    private static final Logger log = LoggerFactory.getLogger(RefundService.class);

    private final RefundRepository refundRepository;
    private final PaymentRepository paymentRepository;
    private final TransactionRepository transactionRepository;
    private final PaymentProvider paymentProvider;

    // ── Request Refund ──────────────────────────────────────────
    @Transactional
    public RefundResponse requestRefund(UUID paymentId, RefundRequest request) {
        Payment payment = findPaymentOrThrow(paymentId);

        // Only COMPLETED or PARTIALLY_REFUNDED payments can be refunded
        if (payment.getStatus() != PaymentStatus.COMPLETED
                && payment.getStatus() != PaymentStatus.PARTIALLY_REFUNDED) {
            throw new InvalidPaymentStateException(
                    "Cannot refund payment — current status: " + payment.getStatus());
        }

        boolean isPartial = request.getAmount() != null;

        if (isPartial) {
            // ── Partial refund (seat management) ───────────────
            validatePartialRefundAmount(request.getAmount(), payment);

            // Block only if there is already a PENDING refund for the same payment
            // (approved/rejected ones are fine — user may cancel more tickets later)
            if (refundRepository.existsByPaymentIdAndStatus(paymentId, RefundStatus.REQUESTED)) {
                throw new InvalidPaymentStateException(
                        "A refund is already pending approval for this payment. " +
                                "Please wait for it to be processed before requesting another.");
            }

        } else {
            // ── Full refund (whole booking cancelled) ───────────
            // Block any second full-refund attempt
            if (refundRepository.existsByPaymentId(paymentId)) {
                throw new InvalidPaymentStateException(
                        "A refund request already exists for this payment");
            }
        }

        // Determine effective amount: use request.amount if present, else full payment
        BigDecimal effectiveAmount = isPartial ? request.getAmount() : payment.getAmount();

        Refund refund = Refund.builder()
                .paymentId(paymentId)
                .amount(effectiveAmount)
                .requestedBy(request.getRequestedBy())
                .reason(request.getReason())
                .status(RefundStatus.REQUESTED)
                .previousPaymentStatus(payment.getStatus().name())
                .build();

        refund = refundRepository.save(refund);
        log.info("Refund requested: refundId={}, paymentId={}, amount={}, partial={}, by={}",
                refund.getId(), paymentId, effectiveAmount, isPartial, request.getRequestedBy());

        return mapToResponse(refund);
    }

    // ── Approve Refund ──────────────────────────────────────────
    @Transactional
    public RefundResponse approveRefund(UUID refundId) {
        Refund refund = findRefundOrThrow(refundId);

        if (refund.getStatus() != RefundStatus.REQUESTED) {
            throw new InvalidPaymentStateException(
                    "Cannot approve refund — current status: " + refund.getStatus());
        }

        Payment payment = findPaymentOrThrow(refund.getPaymentId());

        // Call provider to process the refund
        PaymentResult result = paymentProvider.refundPayment(
                payment.getProviderPaymentId(), refund.getAmount());

        if (!result.isSuccess()) {
            refund.setStatus(RefundStatus.FAILED);
            refundRepository.save(refund);
            throw new InvalidPaymentStateException(
                    "Refund failed at provider: " + result.getMessage());
        }

        // Update refund
        refund.setStatus(RefundStatus.APPROVED);
        refund.setRefundedAt(LocalDateTime.now());
        refundRepository.save(refund);

        // Update payment status:
        // - partial refund  → PARTIALLY_REFUNDED (stays open for more partial refunds)
        // - full refund     → REFUNDED
        boolean isPartialRefund = refund.getAmount().compareTo(payment.getAmount()) < 0;
        payment.setStatus(isPartialRefund ? PaymentStatus.PARTIALLY_REFUNDED : PaymentStatus.REFUNDED);
        paymentRepository.save(payment);

        // Record transaction
        Transaction transaction = Transaction.builder()
                .payment(payment)
                .type(TransactionType.REFUND)
                .amount(refund.getAmount())
                .status(TransactionStatus.SUCCESS)
                .referenceCode(result.getProviderTransactionId())
                .description("Refund approved — reason: " + refund.getReason())
                .build();
        transactionRepository.save(transaction);

        log.info("Refund approved: refundId={}, paymentId={}, amount={}, newPaymentStatus={}",
                refundId, payment.getId(), refund.getAmount(), payment.getStatus());

        return mapToResponse(refund);
    }

    // ── Reject Refund ───────────────────────────────────────────
    @Transactional
    public RefundResponse rejectRefund(UUID refundId) {
        Refund refund = findRefundOrThrow(refundId);

        if (refund.getStatus() != RefundStatus.REQUESTED) {
            throw new InvalidPaymentStateException(
                    "Cannot reject refund — current status: " + refund.getStatus());
        }

        refund.setStatus(RefundStatus.REJECTED);
        refundRepository.save(refund);
        log.info("Refund rejected: refundId={}", refundId);
        return mapToResponse(refund);
    }

    // ── List Refunds for Payment ────────────────────────────────
    public List<RefundResponse> getRefundsByPaymentId(UUID paymentId) {
        findPaymentOrThrow(paymentId);
        return refundRepository.findByPaymentId(paymentId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // ── Helper: Check if payment has pending refund ─────────────
    public boolean hasPendingRefund(UUID paymentId) {
        return refundRepository.existsByPaymentIdAndStatus(paymentId, RefundStatus.REQUESTED);
    }

    // ── Admin: Get All Refunds with Payment Details ─────────────
    public List<AdminRefundResponse> getAllRefunds() {
        List<Refund> refunds = refundRepository.findAll();
        if (refunds.isEmpty()) {
            return List.of();
        }

        Set<UUID> paymentIds = refunds.stream()
                .map(Refund::getPaymentId)
                .collect(Collectors.toSet());

        Map<UUID, Payment> paymentMap = paymentRepository.findAllById(paymentIds)
                .stream()
                .collect(Collectors.toMap(Payment::getId, p -> p));

        return refunds.stream()
                .map(refund -> {
                    Payment payment = paymentMap.get(refund.getPaymentId());
                    return AdminRefundResponse.builder()
                            .refundId(refund.getId())
                            .paymentId(refund.getPaymentId())
                            .bookingId(payment != null ? payment.getBookingId() : null)
                            .userId(payment != null ? payment.getUserId() : null)
                            .amount(refund.getAmount())
                            .status(refund.getStatus())
                            .reason(refund.getReason())
                            .requestedBy(refund.getRequestedBy())
                            .createdAt(refund.getCreatedAt())
                            .refundedAt(refund.getRefundedAt())
                            .build();
                })
                .collect(Collectors.toList());
    }

    // ── Private Helpers ─────────────────────────────────────────
    private void validatePartialRefundAmount(BigDecimal requestedAmount, Payment payment) {
        if (requestedAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidPaymentStateException("Refund amount must be greater than 0");
        }
        // Total already refunded (approved refunds only)
        BigDecimal alreadyRefunded = refundRepository.findByPaymentId(payment.getId())
                .stream()
                .filter(r -> r.getStatus() == RefundStatus.APPROVED)
                .map(Refund::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal remaining = payment.getAmount().subtract(alreadyRefunded);

        if (requestedAmount.compareTo(remaining) > 0) {
            throw new InvalidPaymentStateException(
                    "Requested refund amount (" + requestedAmount + ") exceeds " +
                            "remaining refundable amount (" + remaining + ")");
        }
    }

    private Payment findPaymentOrThrow(UUID id) {
        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new PaymentNotFoundException(id));
        if (payment.isDeleted()) {
            throw new PaymentNotFoundException(id);
        }
        return payment;
    }

    private Refund findRefundOrThrow(UUID id) {
        return refundRepository.findById(id)
                .orElseThrow(() -> new RefundNotFoundException(id));
    }

    private RefundResponse mapToResponse(Refund refund) {
        return RefundResponse.builder()
                .id(refund.getId())
                .paymentId(refund.getPaymentId())
                .amount(refund.getAmount())
                .requestedBy(refund.getRequestedBy())
                .reason(refund.getReason())
                .status(refund.getStatus())
                .createdAt(refund.getCreatedAt())
                .refundedAt(refund.getRefundedAt())
                .build();
    }
}