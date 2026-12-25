package tn.youssef.paymentservice.dto;

import jakarta.validation.constraints.*;
import lombok.*;
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentMethodRequest {
    @NotBlank(message = "Payment method type is required")
    private String type;           // CREDIT_CARD, DEBIT_CARD, MOBILE
    @Size(min = 4, max = 4, message = "Last four digits must be exactly 4 characters")
    private String lastFour;
    private String brand;
    @Min(value = 1, message = "Expiry month must be between 1 and 12")
    @Max(value = 12, message = "Expiry month must be between 1 and 12")
    private Integer expiryMonth;
    @Min(value = 2025, message = "Expiry year must be current or future")
    private Integer expiryYear;
    private String country;
}