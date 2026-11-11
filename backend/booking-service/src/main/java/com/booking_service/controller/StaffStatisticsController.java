
package com.booking_service.controller;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.booking_service.dto.StaffStatisticsResponseDTO;
import com.booking_service.dto.StaffStatisticsChartResponseDTO;
import com.booking_service.dto.StaffStatisticsHistoryDTO;
import com.booking_service.security.jwt.CurrentUserService;
import com.booking_service.service.StaffStatisticsService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/bookings/staff/me/statistics")
@RequiredArgsConstructor
public class StaffStatisticsController {

    private final StaffStatisticsService staffStatisticsService;
    private final CurrentUserService currentUserService;

    // =====================================================
    // 1. THỐNG KÊ TỔNG QUAN
    // =====================================================

    @GetMapping
    public StaffStatisticsResponseDTO getStatistics(
            @RequestParam("from")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime from,

            @RequestParam("to")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime to) {

        Long staffUserId = getCurrentStaffUserId();

        return staffStatisticsService.getStatistics(
                staffUserId,
                from,
                to
        );
    }

    // =====================================================
    // 2. BIỂU ĐỒ THỐNG KÊ
    // =====================================================

    @GetMapping("/chart")
    public StaffStatisticsChartResponseDTO getChart(
            @RequestParam("from")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime from,

            @RequestParam("to")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime to,

            @RequestParam(
                    value = "groupBy",
                    defaultValue = "DAY"
            )
            String groupBy) {

        Long staffUserId = getCurrentStaffUserId();

        return staffStatisticsService.getChart(
                staffUserId,
                from,
                to,
                groupBy
        );
    }

    // =====================================================
    // 3. LỊCH SỬ ĐƠN HOÀN THÀNH
    // =====================================================

    @GetMapping("/history")
    public List<StaffStatisticsHistoryDTO> getHistory(
            @RequestParam("from")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime from,

            @RequestParam("to")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime to) {

        Long staffUserId = getCurrentStaffUserId();

        return staffStatisticsService.getHistory(
                staffUserId,
                from,
                to
        );
    }

    // =====================================================
    // 4. LẤY STAFF ĐANG ĐĂNG NHẬP
    // =====================================================

    private Long getCurrentStaffUserId() {

        Long staffUserId = currentUserService.getCurrentUserId();

        if (staffUserId == null || staffUserId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Vui lòng đăng nhập để xem thống kê"
            );
        }

        return staffUserId;
    }
}
