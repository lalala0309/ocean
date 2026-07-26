package com.booking_service.dto.payment;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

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
    private String paymentMethod;
}