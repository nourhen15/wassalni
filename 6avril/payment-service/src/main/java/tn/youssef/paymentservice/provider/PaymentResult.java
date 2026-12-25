package tn.youssef.paymentservice.provider;

import lombok.*;
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentResult {
    private boolean success;
    private String providerTransactionId;   // ID from the provider (e.g. Stripe's pi_xxx)
    private String message;                 // Human-readable result
    private String errorCode;               // Provider error code (if failed)
}