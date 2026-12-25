package tn.youssef.paymentservice.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import tn.youssef.paymentservice.entity.Payment;
import tn.youssef.paymentservice.enums.PaymentStatus;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, UUID> {
    Optional<Payment> findTopByBookingIdOrderByCreatedAtDesc(UUID bookingId);
    List<Payment> findByBookingIdAndDeletedFalse(UUID bookingId);
    List<Payment> findByStatusAndDeletedFalse(PaymentStatus status);
    List<Payment> findByDeletedFalse();
    List<Payment> findByUserIdAndDeletedFalse(UUID userId);
}
