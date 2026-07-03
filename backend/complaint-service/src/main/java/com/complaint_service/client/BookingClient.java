package com.complaint_service.client;

import com.complaint_service.dto.BookingInfoResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

@FeignClient(name = "BOOKING-SERVICE")
public interface BookingClient {

    @GetMapping("/api/bookings/{bookingId}")
    BookingInfoResponse getBookingById(@PathVariable Long bookingId);
}