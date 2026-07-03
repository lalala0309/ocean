package com.booking_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.booking_service.dto.ComplaintBookingResponse;

@FeignClient(name = "complaint-service-direct", url = "http://localhost:8088")
public interface ComplaintClient {

    @GetMapping("/api/complaints/internal/booking/{bookingId}")
    ComplaintBookingResponse getComplaintByBooking(
            @PathVariable Long bookingId);
}