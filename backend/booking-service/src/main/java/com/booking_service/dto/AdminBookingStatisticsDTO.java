package com.booking_service.dto;

import java.time.LocalDate;
import java.util.List;

public record AdminBookingStatisticsDTO(
        String period,
        LocalDate from,
        LocalDate to,            // ngày cuối của kỳ (bao gồm)
        long total,
        long completed,
        long cancelled,
        double cancelRate,       // phần trăm, ví dụ 3.2
        long todayCount,
        long yesterdayCount,
        List<Point> points
) {
    public record Point(
            String label,
            long total,
            long completed,
            long cancelled
    ) {}
}