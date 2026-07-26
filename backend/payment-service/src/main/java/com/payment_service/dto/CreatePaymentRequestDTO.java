package com.payment_service.dto;

import com.payment_service.enums.PaymentMethod;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreatePaymentRequestDTO {
    private Long bookingId;
    private Long customerId;
    private Long providerId;
    private BigDecimal amount;
    private PaymentMethod paymentMethod;
}