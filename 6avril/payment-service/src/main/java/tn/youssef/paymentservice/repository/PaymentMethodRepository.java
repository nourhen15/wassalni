package tn.youssef.paymentservice.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.youssef.paymentservice.entity.PaymentMethod;

import java.util.UUID;
public interface PaymentMethodRepository extends JpaRepository<PaymentMethod, UUID> {
}