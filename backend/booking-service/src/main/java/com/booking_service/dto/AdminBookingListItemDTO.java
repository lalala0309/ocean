package com.booking_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.booking_service.entity.BookingStatus;
import com.booking_service.entity.BookingType;
import com.booking_service.entity.PaymentStatus;

public record AdminBookingListItemDTO(
        Long bookingId,
        String customerName,
        String customerPhone,
        Long providerId,
        String providerName,        // bước sau mới điền, tạm để null
        String serviceName,
        String packageName,
        LocalDateTime scheduledTime,
        BookingType bookingType,
        String paymentMethod,
        PaymentStatus paymentStatus,
        BookingStatus status,
        BigDecimal totalPrice,
        LocalDateTime createdAt
) {}