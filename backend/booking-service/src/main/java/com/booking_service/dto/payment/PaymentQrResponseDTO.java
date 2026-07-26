package com.booking_service.dto.payment;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

@Data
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