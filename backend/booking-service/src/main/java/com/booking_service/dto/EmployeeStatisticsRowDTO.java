package com.booking_service.dto;

import java.math.BigDecimal;

public interface EmployeeStatisticsRowDTO {

    Long getEmployeeId();

    Long getBookingCount();

    BigDecimal getBookingValue();
}