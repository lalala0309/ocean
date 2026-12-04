package com.booking_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.booking_service.entity.BookingStatus;

public record StaffBookingHistoryRowDTO(
        Long bookingId,
        String serviceName,
        String packageName,
        String customerName,
        LocalDateTime completedAt,
        BigDecimal finalPrice,
        BookingStatus status
) {
}