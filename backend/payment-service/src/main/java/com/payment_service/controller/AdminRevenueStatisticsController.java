package com.payment_service.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.payment_service.dto.AdminRevenueStatisticsDTO;
import com.payment_service.service.AdminRevenueStatisticsService;

import lombok.RequiredArgsConstructor;

/**
 * Admin xem thống kê doanh thu.
 * Chỉ ADMIN mới gọi được (người khác nhận 403).
 */
@RestController
@RequestMapping("/api/payments/admin/statistics")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminRevenueStatisticsController {

    private final AdminRevenueStatisticsService revenueStatisticsService;

    // Ví dụ: GET /api/payments/admin/statistics/revenue?period=WEEK
    @GetMapping("/revenue")
    public AdminRevenueStatisticsDTO revenue(
            @RequestParam(defaultValue = "WEEK") String period) {

        return revenueStatisticsService.getRevenue(period);
    }
}