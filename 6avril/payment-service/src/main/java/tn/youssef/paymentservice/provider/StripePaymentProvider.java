package tn.youssef.paymentservice.provider;

import com.stripe.exception.StripeException;
import com.stripe.model.PaymentIntent;
import com.stripe.model.Refund;
import com.stripe.param.PaymentIntentCreateParams;
import com.stripe.param.PaymentIntentConfirmParams;
import com.stripe.param.RefundCreateParams;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
@Profile("stripe")
public class StripePaymentProvider implements PaymentProvider {

    private static final Logger log = LoggerFactory.getLogger(StripePaymentProvider.class);

    @Override
    public PaymentResult createPaymentIntent(BigDecimal amount, String currency,
                                             String description) {
        try {
            // Stripe expects amounts in the smallest currency unit (millimes for TND)
            long amountInCents = amount.multiply(BigDecimal.valueOf(100)).longValue();

            PaymentIntentCreateParams params = PaymentIntentCreateParams.builder()
                    .setAmount(amountInCents)
                    .setCurrency("usd")
                    .setDescription(description)
                    .addPaymentMethodType("card")
                    .setPaymentMethod("pm_card_visa")     // test card
                    .setConfirm(false)                     // don't confirm yet
                    .build();

            PaymentIntent intent = PaymentIntent.create(params);

            log.info("Stripe: Created PaymentIntent {} — {} {}",
                    intent.getId(), amount, currency);

            return PaymentResult.builder()
                    .success(true)
                    .providerTransactionId(intent.getId())
                    .message("PaymentIntent created: " + intent.getStatus())
                    .build();

        } catch (StripeException e) {
            log.error("Stripe: Failed to create PaymentIntent — {}", e.getMessage());
            return PaymentResult.builder()
                    .success(false)
                    .message("Stripe error: " + e.getMessage())
                    .errorCode(e.getCode())
                    .build();
        }
    }

    @Override
    public PaymentResult confirmPayment(String providerTransactionId) {
        try {
            PaymentIntent intent = PaymentIntent.retrieve(providerTransactionId);

            PaymentIntentConfirmParams params = PaymentIntentConfirmParams.builder()
                    .setPaymentMethod("pm_card_visa")     // test card
                    .setReturnUrl("https://example.com/return")
                    .build();

            intent = intent.confirm(params);

            boolean success = "succeeded".equals(intent.getStatus());
            log.info("Stripe: Confirm {} — status: {}", providerTransactionId, intent.getStatus());

            return PaymentResult.builder()
                    .success(success)
                    .providerTransactionId(intent.getId())
                    .message("Payment " + intent.getStatus())
                    .build();

        } catch (StripeException e) {
            log.error("Stripe: Failed to confirm {} — {}", providerTransactionId, e.getMessage());
            return PaymentResult.builder()
                    .success(false)
                    .providerTransactionId(providerTransactionId)
                    .message("Stripe error: " + e.getMessage())
                    .errorCode(e.getCode())
                    .build();
        }
    }

    @Override
    public PaymentResult refundPayment(String providerTransactionId, BigDecimal amount) {
        try {
            long amountInCents = amount.multiply(BigDecimal.valueOf(100)).longValue();
            RefundCreateParams params = RefundCreateParams.builder()
                    .setPaymentIntent(providerTransactionId)
                    .setAmount(amountInCents)
                    .build();

            Refund refund = Refund.create(params);

            log.info("Stripe: Refund {} — refundId: {}", providerTransactionId, refund.getId());

            return PaymentResult.builder()
                    .success("succeeded".equals(refund.getStatus()))
                    .providerTransactionId(refund.getId())
                    .message("Refund " + refund.getStatus())
                    .build();

        } catch (StripeException e) {
            log.error("Stripe: Failed to refund {} — {}", providerTransactionId, e.getMessage());
            return PaymentResult.builder()
                    .success(false)
                    .providerTransactionId(providerTransactionId)
                    .message("Stripe error: " + e.getMessage())
                    .errorCode(e.getCode())
                    .build();
        }
    }
}
