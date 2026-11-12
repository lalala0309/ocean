package com.payment_service.client;

import com.payment_service.dto.BookingRefundVerificationDTO;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;

@FeignClient(
    name = "BOOKING-SERVICE",
    contextId = "bookingRefundVerificationClient"
)
public interface BookingRefundVerificationClient {

    @GetMapping(
        "/api/bookings/internal/refund-verification/{bookingId}"
    )
    BookingRefundVerificationDTO verify(
            @PathVariable("bookingId") Long bookingId,

            @RequestHeader("X-Internal-Service-Key")
            String internalServiceKey
    );
}