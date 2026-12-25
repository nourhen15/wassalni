package tn.youssef.paymentservice.dto;


import tn.youssef.paymentservice.enums.PaymentMethodType;
import tn.youssef.paymentservice.enums.PaymentProviderType;
import tn.youssef.paymentservice.enums.PaymentStatus;

import lombok.*;
import tn.youssef.paymentservice.enums.RiskLevel;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentResponse {
    private UUID id;
    private UUID bookingId;
    private UUID userId;
    private BigDecimal amount;
    private String currency;
    private PaymentMethodType method;
    private PaymentStatus status;
    private RiskLevel riskLevel;
    private Double fraudScore;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private PaymentMethodResponse paymentMethod;
    private PaymentProviderType provider;
    private String providerPaymentId;
    private RefundResponse refund;
}


