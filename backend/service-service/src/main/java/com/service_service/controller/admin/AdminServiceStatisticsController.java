package com.service_service.controller.admin;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.service_service.repository.ServiceRepository;

import lombok.RequiredArgsConstructor;

/**
 * Admin xem số liệu tổng quan về dịch vụ và đánh giá.
 * Chỉ ADMIN mới gọi được (người khác nhận 403).
 */
@RestController
@RequestMapping("/api/services/admin/statistics")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminServiceStatisticsController {

    private final ServiceRepository serviceRepository;

    // GET /api/services/admin/statistics/overview
    @GetMapping("/overview")
    public OverviewResponse overview() {
        long serviceCount = serviceRepository.countActiveServices();

        Long sumValue = serviceRepository.sumRatingSum();
        Long countValue = serviceRepository.sumRatingCount();

        long ratingSum = sumValue == null ? 0 : sumValue;
        long ratingCount = countValue == null ? 0 : countValue;

        // Điểm trung bình toàn sàn, làm tròn 1 chữ số (4.7).
        double ratingAvg = ratingCount == 0
                ? 0
                : Math.round(ratingSum * 10.0 / ratingCount) / 10.0;

        return new OverviewResponse(serviceCount, ratingCount, ratingAvg);
    }

    public record OverviewResponse(
            long serviceCount,   // số dịch vụ đang bật
            long ratingCount,    // tổng số lượt đánh giá
            double ratingAvg     // điểm trung bình toàn sàn
    ) {}
}