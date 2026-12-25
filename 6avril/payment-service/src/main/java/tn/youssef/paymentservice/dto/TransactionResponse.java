package tn.youssef.paymentservice.dto;


import tn.youssef.paymentservice.enums.TransactionStatus;
import tn.youssef.paymentservice.enums.TransactionType;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;



@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TransactionResponse {
    private UUID id;
    private TransactionType type;
    private BigDecimal amount;
    private TransactionStatus status;
    private String referenceCode;
    private String description;
    private LocalDateTime timestamp;
}
