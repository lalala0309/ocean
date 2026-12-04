package com.booking_service.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public enum AdminPeriod {
    WEEK, MONTH, YEAR, ALL;

    // Đầu kỳ (tuần bắt đầu từ thứ Hai). ALL -> null = không lọc.
    public LocalDateTime start(LocalDate today) {
        return switch (this) {
            case WEEK -> today
                    .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
                    .atStartOfDay();
            case MONTH -> today.withDayOfMonth(1).atStartOfDay();
            case YEAR -> today.withDayOfYear(1).atStartOfDay();
            case ALL -> null;
        };
    }

    // Cuối kỳ (không bao gồm mốc này). ALL -> null.
    public LocalDateTime end(LocalDate today) {
        return switch (this) {
            case WEEK -> start(today).plusWeeks(1);
            case MONTH -> start(today).plusMonths(1);
            case YEAR -> start(today).plusYears(1);
            case ALL -> null;
        };
    }

    // Đọc từ chuỗi người dùng gửi; rỗng -> ALL; sai -> lỗi 400.
    public static AdminPeriod from(String value) {
        if (value == null || value.isBlank()) {
            return ALL;
        }
        try {
            return AdminPeriod.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "period chỉ nhận WEEK, MONTH, YEAR hoặc ALL"
            );
        }
    }
}