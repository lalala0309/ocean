package com.payment_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.payment_service.enums.PaymentMethod;
import com.payment_service.enums.PaymentStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentDetailResponseDTO {
    private Long paymentId;
    private Long bookingId;
    private String paymentCode;
    private BigDecimal amount;
    private PaymentMethod paymentMethod;
    private PaymentStatus status;
    private LocalDateTime expiredAt;
}