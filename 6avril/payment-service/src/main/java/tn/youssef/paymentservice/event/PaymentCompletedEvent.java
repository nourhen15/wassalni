package tn.youssef.paymentservice.event;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentCompletedEvent {
    private UUID paymentId;
    private Long bookingId;
    private Long userId;
    private BigDecimal amount;
    private String status;      // SUCCESS or FAILED
    private String failureReason;
    
    @Builder.Default
    private LocalDateTime timestamp = LocalDateTime.now();
}
