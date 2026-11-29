package com.payment_service.dto;

import com.payment_service.entity.ProviderPayout;
import com.payment_service.enums.ProviderPayoutStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ProviderPayoutResponseDTO(
        Long payoutId,
        String payoutCode,
        Long bookingId,
        BigDecimal grossAmount,
        BigDecimal platformFee,
        BigDecimal netAmount,
        String currency,
        ProviderPayoutStatus status,
        LocalDateTime completedAt,
        LocalDateTime createdAt,
        String paymentMethod,
        BigDecimal feeRate
) {
    public static ProviderPayoutResponseDTO from(ProviderPayout p) {
        return new ProviderPayoutResponseDTO(
                p.getPayoutId(),
                p.getPayoutCode(),
                p.getBookingId(),
                p.getGrossAmount(),
                p.getPlatformFee(),
                p.getNetAmount(),
                p.getCurrency(),
                p.getStatus(),
                p.getCompletedAt(),
                p.getCreatedAt(),
                // Dữ liệu cũ chưa có hình thức: hiểu là SEPAY.
                p.getPaymentMethod() != null
                        ? p.getPaymentMethod()
                        : "SEPAY",
                p.getFeeRate()
        );
    }
}