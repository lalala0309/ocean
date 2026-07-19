package com.provider_service.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.provider_service.dto.internal.InternalBookingCompletedRequestDTO;
import com.provider_service.dto.internal.InternalReviewCreatedRequestDTO;
import com.provider_service.service.ProviderStatisticInternalService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/providers/internal/statistics")
@RequiredArgsConstructor
public class ProviderStatisticInternalController {

    private final ProviderStatisticInternalService statisticService;

    /**
     * Được booking-service gọi khi booking chuyển sang COMPLETED.
     */
    @PostMapping("/booking-completed")
    public ResponseEntity<?> recordBookingCompleted(
            @RequestBody InternalBookingCompletedRequestDTO request) {

        statisticService.recordBookingCompleted(request);

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "Đã cập nhật lượt đặt cho nhà cung cấp và nhân viên"));
    }

    /**
     * Được review-service gọi khi review hợp lệ.
     */
    @PostMapping("/review-created")
    public ResponseEntity<?> recordReviewCreated(
            @RequestBody InternalReviewCreatedRequestDTO request) {

        statisticService.recordReviewCreated(request);

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "Đã cập nhật đánh giá cho nhà cung cấp và nhân viên"));
    }
}
