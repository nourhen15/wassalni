package tn.youssef.paymentservice.provider;

import java.math.BigDecimal;

public interface  PaymentProvider {
    /** Create a payment intent — reserves the funds */
    PaymentResult createPaymentIntent(BigDecimal amount, String currency, String description);
    /** Confirm/capture the payment */
    PaymentResult confirmPayment(String providerTransactionId);
    /** Refund a previously confirmed payment */
    PaymentResult refundPayment(String providerTransactionId, BigDecimal amount);
}
