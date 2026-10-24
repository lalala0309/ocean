
package com.provider_service.service;

import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.provider_service.client.BookingClient;
import com.provider_service.dto.ProviderBookingStatisticsResponseDTO;
import com.provider_service.dto.ProviderRevenueChartResponseDTO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderRevenueStatisticsService {

    private final BookingClient bookingClient;

    private final ProviderRevenueAccessService revenueAccessService;

    @Value("${internal.service-key}")
    private String internalServiceKey;

    /**
     * Thong ke tong quan.
     * Giu nguyen chuc nang da kiem thu thanh cong.
     */
    public ProviderBookingStatisticsResponseDTO getStatistics(
            Long providerId,
            LocalDateTime from,
            LocalDateTime to,
            String authorization
    ) {

        // Xac minh quyen so huu Provider
        revenueAccessService.verifyOwnership(
                providerId,
                authorization
        );

        // Kiem tra khoang thoi gian
        validateTimeRange(from, to);

        // Goi Booking Service qua Eureka
        return bookingClient.getProviderBookingStatistics(
                providerId,
                from.toString(),
                to.toString(),
                internalServiceKey
        );
    }

    /**
     * Thong ke bieu do theo ngay hoac thang.
     */
    public ProviderRevenueChartResponseDTO getRevenueChart(
            Long providerId,
            LocalDateTime from,
            LocalDateTime to,
            String groupBy,
            String authorization
    ) {

        // Xac minh quyen so huu truoc khi lay du lieu
        revenueAccessService.verifyOwnership(
                providerId,
                authorization
        );

        // Kiem tra khoang thoi gian
        validateTimeRange(from, to);

        // Kiem tra kieu thong ke
        if (groupBy == null ||
                (!groupBy.equalsIgnoreCase("DAY")
                        && !groupBy.equalsIgnoreCase("MONTH"))) {

            throw new IllegalArgumentException(
                    "groupBy chỉ hỗ trợ DAY hoặc MONTH"
            );
        }

        // Goi Booking Service qua Eureka
        return bookingClient.getProviderRevenueChart(
                providerId,
                from.toString(),
                to.toString(),
                groupBy.toUpperCase(java.util.Locale.ROOT),
                internalServiceKey
        );
    }

    /**
     * Kiem tra khoang thoi gian dung chung.
     */
    private void validateTimeRange(
            LocalDateTime from,
            LocalDateTime to
    ) {

        if (from == null || to == null || !from.isBefore(to)) {

            throw new IllegalArgumentException(
                    "Khoảng thời gian thống kê không hợp lệ"
            );
        }
    }
}
