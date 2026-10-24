package com.map_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

import com.map_service.dto.BookingStaffNearbyRequestDTO;


@FeignClient(
        name = "${services.booking-service.name:BOOKING-SERVICE}"
)
public interface BookingNotificationClient {

    @PostMapping(
            "/internal/bookings/{bookingId}/notifications/staff-nearby"
    )
    void notifyStaffNearby(

            @PathVariable("bookingId")
            Long bookingId,

            @RequestHeader(
                    "X-Internal-Service-Key"
            )
            String internalServiceKey,

            @RequestBody
            BookingStaffNearbyRequestDTO request
    );
}