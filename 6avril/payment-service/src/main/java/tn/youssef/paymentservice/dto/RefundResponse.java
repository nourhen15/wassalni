package tn.youssef.paymentservice.dto;

import lombok.*;
import tn.youssef.paymentservice.enums.RefundStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RefundResponse {
    private UUID id;
    private UUID paymentId;
    private BigDecimal amount;
    private String requestedBy;
    private String reason;
    private RefundStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime refundedAt;
}