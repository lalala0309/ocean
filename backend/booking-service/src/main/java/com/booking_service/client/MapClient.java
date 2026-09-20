package com.booking_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;

import com.booking_service.dto.map.ArrivalCheckResponseDTO;

@FeignClient(name = "MAP-SERVICE")
public interface MapClient {

    /**
     * Kiểm tra GPS khi nhân viên báo đã đến.
     */
    @GetMapping("/api/map/tracking/{bookingId}/arrival-check")
    ArrivalCheckResponseDTO checkArrival(
            @PathVariable("bookingId") Long bookingId,
            @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization
    );

    /**
     * Dừng tracking khi booking bắt đầu thực hiện dịch vụ.
     *
     * Map Service sẽ xóa:
     * - tracking:booking:{bookingId}
     * - tracking:employee:{userId} nếu vị trí đó vẫn thuộc booking này.
     */
    @DeleteMapping("/api/map/tracking/{bookingId}")
    void stopTracking(
            @PathVariable("bookingId") Long bookingId,
            @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization
    );
}