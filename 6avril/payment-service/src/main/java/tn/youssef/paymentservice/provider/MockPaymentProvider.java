package tn.youssef.paymentservice.provider;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import java.math.BigDecimal;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;
@Component
@Profile("!stripe")
public class MockPaymentProvider implements PaymentProvider {
    private static final Logger log = LoggerFactory.getLogger(MockPaymentProvider.class);
    @Override
    public PaymentResult createPaymentIntent(BigDecimal amount, String currency,
                                             String description) {
        // Simulate network delay (50-200ms)
        simulateDelay();
        String providerTxId = "mock_pi_" + UUID.randomUUID().toString().substring(0, 8);
        log.info("MockProvider: Created payment intent {} — {} {}",
                providerTxId, amount, currency);
        return PaymentResult.builder()
                .success(true)
                .providerTransactionId(providerTxId)
                .message("Payment intent created successfully")
                .build();
    }
    @Override
    public PaymentResult confirmPayment(String providerTransactionId) {
        simulateDelay();
        // Simulate: 80% success, 20% failure
        boolean success = ThreadLocalRandom.current().nextInt(100) < 80;
        log.info("MockProvider: Confirm {} — result: {}",
                providerTransactionId, success ? "SUCCESS" : "DECLINED");
        if (success) {
            return PaymentResult.builder()
                    .success(true)
                    .providerTransactionId(providerTransactionId)
                    .message("Payment confirmed successfully")
                    .build();
        } else {
            return PaymentResult.builder()
                    .success(false)
                    .providerTransactionId(providerTransactionId)
                    .message("Payment declined by issuing bank")
                    .errorCode("CARD_DECLINED")
                    .build();
        }
    }
    @Override
    public PaymentResult refundPayment(String providerTransactionId, BigDecimal amount) {
        simulateDelay();
        String refundId = "mock_re_" + UUID.randomUUID().toString().substring(0, 8);
        log.info("MockProvider: Refund {} — amount: {} — refundId: {}",
                providerTransactionId, amount, refundId);
        return PaymentResult.builder()
                .success(true)
                .providerTransactionId(refundId)
                .message("Refund processed successfully")
                .build();
    }
    private void simulateDelay() {
        try {
            Thread.sleep(ThreadLocalRandom.current().nextInt(50, 200));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}