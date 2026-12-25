package tn.youssef.paymentservice.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Table;
import lombok.*;
import jakarta.persistence.*;
import lombok.*;
import tn.youssef.paymentservice.enums.TransactionStatus;
import tn.youssef.paymentservice.enums.TransactionType;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;


@Entity
@Table(name = "transactions", indexes = {
        @Index(name = "idx_transaction_payment_id", columnList = "payment_id"),
        @Index(name = "idx_transaction_reference", columnList = "referenceCode")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Transaction {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "payment_id", nullable = false)
    private Payment payment;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TransactionType type;
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TransactionStatus status;
    @Column(unique = true, nullable = false)
    private String referenceCode;
    private String description;
    @Column(updatable = false)
    private LocalDateTime timestamp;
    @PrePersist
    protected void onCreate() {
        this.timestamp = LocalDateTime.now();
    }

}
