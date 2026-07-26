package com.booking_service.dto.payment;

import com.booking_service.entity.PaymentStatus;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdatePaymentStatusRequestDTO {
    private PaymentStatus paymentStatus;
}