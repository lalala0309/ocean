package com.map_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.map_service.dto.BookingMapDTO;

/**
 * Feign Client dùng để map-service gọi sang BOOKING-SERVICE
 * thông qua Eureka Service Discovery.
 *
 * Cung cấp thông tin booking cần thiết cho Map Live.
 */
@FeignClient(name = "BOOKING-SERVICE", contextId = "bookingClient")
public interface BookingClient {

    /**
     * Lấy dữ liệu cần thiết để khởi tạo Map Live.
     */
    @GetMapping("/api/bookings/internal/map/{bookingId}")
    BookingMapDTO getBookingForMap(
            @PathVariable("bookingId") Long bookingId);
}
