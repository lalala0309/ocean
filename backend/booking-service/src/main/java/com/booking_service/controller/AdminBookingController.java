package com.booking_service.controller;

import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.booking_service.dto.AdminBookingListItemDTO;
import com.booking_service.dto.AdminBookingStatisticsDTO;
import com.booking_service.entity.BookingStatus;
import com.booking_service.entity.BookingType;
import com.booking_service.entity.PaymentStatus;
import com.booking_service.service.AdminBookingService;
import com.booking_service.service.AdminBookingStatisticsService;

import lombok.RequiredArgsConstructor;

/**
 * Admin xem danh sách và thống kê booking.
 * Chỉ ADMIN mới gọi được (người khác nhận 403).
 */
@RestController
@RequestMapping("/api/bookings/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminBookingController {

    private final AdminBookingService adminBookingService;
    private final AdminBookingStatisticsService adminBookingStatisticsService;

    // Ví dụ: GET /api/bookings/admin?period=WEEK&status=COMPLETED&page=0&size=10
    @GetMapping
    public Page<AdminBookingListItemDTO> list(
            @RequestParam(required = false) BookingStatus status,
            @RequestParam(required = false) BookingType bookingType,
            @RequestParam(required = false) PaymentStatus paymentStatus,
            @RequestParam(required = false) String period,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return adminBookingService.search(
                status, bookingType, paymentStatus,
                period, keyword, page, size);
    }

    // Ví dụ: GET /api/bookings/admin/statistics?period=WEEK
    // period: WEEK | MONTH | YEAR
    @GetMapping("/statistics")
    public AdminBookingStatisticsDTO statistics(
            @RequestParam(defaultValue = "WEEK") String period) {

        return adminBookingStatisticsService.getStatistics(period);
    }
}