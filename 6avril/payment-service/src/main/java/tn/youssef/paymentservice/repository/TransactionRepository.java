package tn.youssef.paymentservice.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.youssef.paymentservice.entity.Transaction;

import java.util.List;
import java.util.UUID;

public interface TransactionRepository extends JpaRepository<Transaction, UUID> {
    List<Transaction> findByPaymentId(UUID paymentId);
}
