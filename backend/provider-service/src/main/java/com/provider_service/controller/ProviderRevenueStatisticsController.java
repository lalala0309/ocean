
package com.provider_service.controller;

import java.time.LocalDateTime;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.provider_service.dto.ProviderBookingStatisticsResponseDTO;
import com.provider_service.dto.ProviderRevenueChartResponseDTO;
import com.provider_service.service.ProviderRevenueStatisticsService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/providers")
@RequiredArgsConstructor
public class ProviderRevenueStatisticsController {

    private final ProviderRevenueStatisticsService statisticsService;

    /**
     * Thong ke tong quan gia tri don hoan thanh.
     * Giu nguyen API da kiem thu thanh cong.
     */
    @GetMapping("/{providerId}/revenue/statistics")
    public ProviderBookingStatisticsResponseDTO getStatistics(
            @PathVariable Long providerId,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime from,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime to,

            @RequestHeader(
                    value = HttpHeaders.AUTHORIZATION,
                    required = false
            )
            String authorization
    ) {

        return statisticsService.getStatistics(
                providerId,
                from,
                to,
                authorization
        );
    }

    /**
     * Thong ke bieu do gia tri don hoan thanh.
     * Ho tro groupBy = DAY hoac MONTH.
     * Chi Provider so huu moi duoc xem.
     */
    @GetMapping("/{providerId}/revenue/chart")
    public ProviderRevenueChartResponseDTO getRevenueChart(
            @PathVariable Long providerId,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime from,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime to,

            @RequestParam(defaultValue = "DAY")
            String groupBy,

            @RequestHeader(
                    value = HttpHeaders.AUTHORIZATION,
                    required = false
            )
            String authorization
    ) {

        return statisticsService.getRevenueChart(
                providerId,
                from,
                to,
                groupBy,
                authorization
        );
    }
}
