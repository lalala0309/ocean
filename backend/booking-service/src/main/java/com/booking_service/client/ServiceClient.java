package com.booking_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.booking_service.dto.ServiceResponseDTO;
import com.booking_service.dto.client.BookingCompletedStatisticsRequest;

@FeignClient(name = "SERVICE-SERVICE")
public interface ServiceClient {

    @GetMapping("/api/services/{serviceId}")
    ServiceResponseDTO getService(
            @PathVariable("serviceId") Long serviceId);

    /**
     * Cập nhật lượt hoàn thành của service và package.
     *
     * Service Service đã chống cộng trùng bằng:
     * BOOKING_COMPLETED + bookingId.
     */
    @PostMapping("/api/services/internal/statistics/booking-completed")
    void recordBookingCompleted(
            @RequestBody BookingCompletedStatisticsRequest request);
}
