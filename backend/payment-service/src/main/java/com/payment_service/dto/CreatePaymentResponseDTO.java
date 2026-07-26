package com.payment_service.dto;

import com.payment_service.enums.PaymentStatus;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreatePaymentResponseDTO {
    private Long paymentId;
    private String paymentCode;
    private PaymentStatus status;
    private LocalDateTime expiredAt;
}