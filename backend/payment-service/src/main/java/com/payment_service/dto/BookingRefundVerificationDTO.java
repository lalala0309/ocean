package com.payment_service.dto;

public record BookingRefundVerificationDTO(
        Long bookingId,
        Long customerId,
        String bookingStatus,
        String paymentMethod,
        String paymentStatus,
        String refundReason
) {
}