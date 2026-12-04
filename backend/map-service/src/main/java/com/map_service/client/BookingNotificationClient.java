package com.map_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

import com.map_service.dto.BookingStaffNearbyRequestDTO;

/**
 * Feign Client dùng để gửi yêu cầu thông báo
 * sang BOOKING-SERVICE thông qua Eureka Service Discovery.
 */
@FeignClient(name = "BOOKING-SERVICE", contextId = "bookingNotificationClient")
public interface BookingNotificationClient {

    /**
     * Thông báo khi nhân viên đến gần vị trí khách hàng.
     */
    @PostMapping("/internal/bookings/{bookingId}/notifications/staff-nearby")
    void notifyStaffNearby(

            @PathVariable("bookingId") Long bookingId,

            @RequestHeader("X-Internal-Service-Key") String internalServiceKey,

            @RequestBody BookingStaffNearbyRequestDTO request);
}
