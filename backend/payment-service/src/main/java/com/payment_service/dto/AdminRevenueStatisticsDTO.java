package com.payment_service.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record AdminRevenueStatisticsDTO(
        String period,
        LocalDate from,
        LocalDate to,                   // ngày cuối của kỳ (bao gồm)
        BigDecimal totalGross,          // tổng tiền đơn kỳ này
        BigDecimal totalPlatformFee,    // tổng phí sàn kỳ này
        BigDecimal previousGross,       // tổng tiền đơn kỳ trước
        BigDecimal previousPlatformFee, // tổng phí sàn kỳ trước
        BigDecimal todayPlatformFee,
        BigDecimal yesterdayPlatformFee,
        List<Point> points
) {
    public record Point(
            String label,
            BigDecimal gross,
            BigDecimal platformFee
    ) {}
}