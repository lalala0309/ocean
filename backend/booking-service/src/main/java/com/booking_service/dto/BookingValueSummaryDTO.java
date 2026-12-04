package com.booking_service.dto;

import java.math.BigDecimal;

public record BookingValueSummaryDTO(
        Long bookingCount,
        BigDecimal bookingValue
) {
}