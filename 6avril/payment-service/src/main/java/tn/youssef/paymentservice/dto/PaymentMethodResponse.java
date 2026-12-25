package tn.youssef.paymentservice.dto;

import lombok.*;
import java.util.UUID;
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentMethodResponse {
    private UUID id;
    private String type;
    private String lastFour;
    private String brand;
    private Integer expiryMonth;
    private Integer expiryYear;
    private String country;
}