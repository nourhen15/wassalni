package tn.youssef.paymentservice.entity;

import jakarta.persistence.*;
import lombok.*;
import tn.youssef.paymentservice.enums.PaymentMethodType;
import tn.youssef.paymentservice.enums.PaymentProviderType;
import tn.youssef.paymentservice.enums.PaymentStatus;
import tn.youssef.paymentservice.enums.RiskLevel;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "payments", indexes = {
        @Index(name = "idx_payment_booking_id", columnList = "bookingId"),
        @Index(name = "idx_payment_status", columnList = "status")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Payment {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(nullable = false)
    private UUID bookingId;
    @Column(nullable = false)
    private UUID userId;
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;
    @Column(nullable = false, length = 3)
    private String currency;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentMethodType method;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentStatus status;
    @OneToMany(mappedBy = "payment", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Transaction> transactions;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "payment_method_id")
    private PaymentMethod paymentMethod;

    // ── New fields ──────────────────────────────────────
    @Enumerated(EnumType.STRING)
    private RiskLevel riskLevel;
    private Double fraudScore;


    @Builder.Default
    private boolean deleted = false;
    private LocalDateTime deletedAt;
    // ────────────────────────────────────────────────────
    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @UpdateTimestamp
    private LocalDateTime updatedAt;

    @Enumerated(EnumType.STRING)
    private PaymentProviderType provider;
    private String providerPaymentId; // e.g. "mock_pi_a1b2c3d4" or Stripe's "pi_xxx"

    
}
