package tn.youssef.paymentservice.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.youssef.paymentservice.entity.Refund;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
public interface RefundRepository extends JpaRepository<Refund, UUID> {
    List<Refund> findByPaymentId(UUID paymentId);
    boolean existsByPaymentIdAndStatus(UUID paymentId, tn.youssef.paymentservice.enums.RefundStatus status);
    boolean existsByPaymentId(UUID paymentId);
    List<Refund> findByPaymentIdIn(Collection<UUID> paymentIds);
}
