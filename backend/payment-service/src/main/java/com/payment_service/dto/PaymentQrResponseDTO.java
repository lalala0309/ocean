package com.payment_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PaymentQrResponseDTO {

    private Long paymentId;
    private Long bookingId;

    private String bankCode;
    private String accountNumber;
    private String accountName;

    private BigDecimal amount;
    private String transferContent;

    private String qrUrl;

    private LocalDateTime expiredAt;
}