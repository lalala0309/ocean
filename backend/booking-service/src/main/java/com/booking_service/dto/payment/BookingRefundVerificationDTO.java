package com.booking_service.dto.payment;

public record BookingRefundVerificationDTO(
        Long bookingId,
        Long customerId,
        String bookingStatus,
        String paymentMethod,
        String paymentStatus,
        String refundReason
) {
}