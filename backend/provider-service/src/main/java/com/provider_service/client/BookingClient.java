
package com.provider_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;

import com.provider_service.dto.ProviderBookingStatisticsResponseDTO;
import com.provider_service.dto.ProviderRevenueChartResponseDTO;

@FeignClient(name = "BOOKING-SERVICE")
public interface BookingClient {

    /**
     * Kiểm tra danh sách nhân viên đang bận.
     * Giữ nguyên chức năng hiện tại.
     */
    @GetMapping("/api/bookings/internal/busy-employees")
    List<Long> getBusyEmployeeIds(
            @RequestParam("employeeIds") List<Long> employeeIds
    );

    /**
     * Lấy thống kê tổng quan của Provider.
     * Giữ nguyên API đã kiểm thử thành công.
     */
    @GetMapping("/api/bookings/internal/statistics/providers/{providerId}")
    ProviderBookingStatisticsResponseDTO getProviderBookingStatistics(
            @PathVariable("providerId") Long providerId,
            @RequestParam("from") String from,
            @RequestParam("to") String to,
            @RequestHeader("X-Internal-Service-Key")
            String internalServiceKey
    );

    /**
     * Lấy dữ liệu biểu đồ theo ngày hoặc tháng.
     * Gọi Booking Service qua Eureka.
     */
    @GetMapping("/api/bookings/internal/statistics/providers/{providerId}/chart")
    ProviderRevenueChartResponseDTO getProviderRevenueChart(
            @PathVariable("providerId") Long providerId,
            @RequestParam("from") String from,
            @RequestParam("to") String to,
            @RequestParam("groupBy") String groupBy,
            @RequestHeader("X-Internal-Service-Key")
            String internalServiceKey
    );
}
