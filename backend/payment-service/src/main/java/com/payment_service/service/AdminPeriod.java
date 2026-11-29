package com.payment_service.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public enum AdminPeriod {
    WEEK, MONTH, YEAR;

    // Đầu kỳ hiện tại (tuần bắt đầu từ thứ Hai).
    public LocalDateTime start(LocalDate today) {
        return switch (this) {
            case WEEK -> today
                    .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
                    .atStartOfDay();
            case MONTH -> today.withDayOfMonth(1).atStartOfDay();
            case YEAR -> today.withDayOfYear(1).atStartOfDay();
        };
    }

    // Cuối kỳ hiện tại (không bao gồm mốc này).
    public LocalDateTime end(LocalDate today) {
        return switch (this) {
            case WEEK -> start(today).plusWeeks(1);
            case MONTH -> start(today).plusMonths(1);
            case YEAR -> start(today).plusYears(1);
        };
    }

    // Đầu kỳ liền trước (để so sánh phần trăm).
    public LocalDateTime previousStart(LocalDate today) {
        return switch (this) {
            case WEEK -> start(today).minusWeeks(1);
            case MONTH -> start(today).minusMonths(1);
            case YEAR -> start(today).minusYears(1);
        };
    }

    // Rỗng -> WEEK; sai -> lỗi 400.
    public static AdminPeriod from(String value) {
        if (value == null || value.isBlank()) {
            return WEEK;
        }
        try {
            return AdminPeriod.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "period chỉ nhận WEEK, MONTH hoặc YEAR");
        }
    }
}