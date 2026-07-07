package com.map_service.client;

import com.map_service.dto.BookingMapDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Feign Client dùng để map-service gọi sang booking-service.
 *
 * map-service không có database riêng, nên mọi thông tin booking như:
 * - bookingId
 * - status
 * - providerId
 * - staffUserId
 * - customerLatitude
 * - customerLongitude
 *
 * đều phải lấy từ booking-service.
 */
@FeignClient(
        name = "booking-service",
        url = "${services.booking-service.url}"
)
public interface BookingClient {

    /**
     * API internal bên booking-service.
     *
     * Mục đích:
     * Lấy dữ liệu cần thiết để khởi tạo Map Live.
     */
    @GetMapping("/api/bookings/internal/map/{bookingId}")
    BookingMapDTO getBookingForMap(@PathVariable Long bookingId);
}