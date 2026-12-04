package com.booking_service.dto;

import java.math.BigDecimal;

public interface BookingChartRowDTO {

    String getPeriod();

    Long getBookingCount();

    BigDecimal getBookingValue();
}