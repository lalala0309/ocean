
package com.booking_service.controller;

import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.booking_service.dto.ProviderBookingStatisticsDTO;
import com.booking_service.dto.ProviderRevenueChartDTO;
import com.booking_service.service.ProviderBookingStatisticsService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/bookings/internal/statistics")
@RequiredArgsConstructor
public class ProviderBookingStatisticsController {

    private final ProviderBookingStatisticsService statisticsService;

    @Value("${internal.service-key}")
    private String internalServiceKey;

    // API thong ke tong quan - GIU NGUYEN
    @GetMapping("/providers/{providerId}")
    public ProviderBookingStatisticsDTO getStatistics(
            @PathVariable Long providerId,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime from,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime to,

            @RequestHeader(
                    value = "X-Internal-Service-Key",
                    required = false
            )
            String suppliedServiceKey
    ) {

        validateInternalServiceKey(suppliedServiceKey);

        return statisticsService.getStatistics(
                providerId,
                from,
                to
        );
    }

    // API moi: Thong ke bieu do theo ngay/thang
    @GetMapping("/providers/{providerId}/chart")
    public ProviderRevenueChartDTO getRevenueChart(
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
                    value = "X-Internal-Service-Key",
                    required = false
            )
            String suppliedServiceKey
    ) {

        validateInternalServiceKey(suppliedServiceKey);

        return statisticsService.getRevenueChart(
                providerId,
                from,
                to,
                groupBy
        );
    }

    // Dung chung xac thuc cho hai API noi bo
    private void validateInternalServiceKey(String suppliedServiceKey) {

        if (suppliedServiceKey == null
                || internalServiceKey == null
                || internalServiceKey.isBlank()
                || !internalServiceKey.equals(suppliedServiceKey)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Internal service key không hợp lệ"
            );
        }
    }
}
