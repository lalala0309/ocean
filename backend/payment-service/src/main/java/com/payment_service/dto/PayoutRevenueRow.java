package com.payment_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

// Một dòng nhẹ dùng để cộng doanh thu.
public record PayoutRevenueRow(
        LocalDateTime completedAt,
        BigDecimal grossAmount,
        BigDecimal platformFee
) {}