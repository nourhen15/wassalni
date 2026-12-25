package tn.youssef.paymentservice.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.UUID;
@Entity
@Table(name = "payment_methods")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentMethod {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(nullable = false)
    private String type;           // CREDIT_CARD, DEBIT_CARD, MOBILE
    @Column(length = 4)
    private String lastFour;       // "4242"
    private String brand;           // VISA, MASTERCARD, etc.
    private Integer expiryMonth;    // 1–12
    private Integer expiryYear;     // e.g. 2027
    private String country;         // Issuing country
    @Column(updatable = false)
    private LocalDateTime createdAt;
    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }
}
