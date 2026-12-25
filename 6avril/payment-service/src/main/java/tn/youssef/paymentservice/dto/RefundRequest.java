package tn.youssef.paymentservice.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RefundRequest {

    @NotBlank(message = "Requested by is required")
    private String requestedBy;

    @NotBlank(message = "Reason is required")
    private String reason;

    /**
     * Optional: amount to refund.
     * - null  → full refund (legacy behaviour, unchanged)
     * - value → partial refund (seat management use case)
     * Must be > 0 and ≤ original payment amount (validated in service).
     */
    @DecimalMin(value = "0.01", message = "Refund amount must be greater than 0")
    private BigDecimal amount;
}