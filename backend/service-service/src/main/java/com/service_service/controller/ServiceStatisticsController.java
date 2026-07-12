package com.service_service.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.service_service.dto.statistics.BookingCompletedStatisticsRequest;
import com.service_service.dto.statistics.ReviewCreatedStatisticsRequest;
import com.service_service.service.ServiceStatisticsService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/services/internal/statistics")
@RequiredArgsConstructor
public class ServiceStatisticsController {

    private final ServiceStatisticsService statisticsService;

    @PostMapping("/booking-completed")
    public ResponseEntity<Map<String, Object>> bookingCompleted(
            @RequestBody BookingCompletedStatisticsRequest request) {

        statisticsService.recordBookingCompleted(request);

        return ResponseEntity.ok(
                Map.of(
                        "success", true,
                        "message",
                        "Đã cập nhật thống kê booking hoàn thành"));
    }

    @PostMapping("/review-created")
    public ResponseEntity<Map<String, Object>> reviewCreated(
            @RequestBody ReviewCreatedStatisticsRequest request) {

        statisticsService.recordReviewCreated(request);

        return ResponseEntity.ok(
                Map.of(
                        "success", true,
                        "message",
                        "Đã cập nhật thống kê đánh giá"));
    }
}
