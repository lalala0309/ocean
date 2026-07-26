package com.booking_service.dto.payment;

import java.math.BigDecimal;
import java.time.LocalDateTime;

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
    private String paymentMethod;
    private String status;
    private LocalDateTime expiredAt;
}