package com.booking_service.dto;

import java.time.LocalDateTime;

import com.booking_service.entity.BookingStatus;

public record BookingCountRowDTO(
        LocalDateTime createdAt,
        BookingStatus status
) {
}