package com.review_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.review_service.dto.booking.BookingInfoResponseDTO;
import com.review_service.dto.booking.BookingReviewInfoResponseDTO;

@FeignClient(name = "BOOKING-SERVICE")
public interface BookingClient {

    @GetMapping("/api/bookings/{bookingId}")
    BookingInfoResponseDTO getBookingDetail(@PathVariable Long bookingId);

    @GetMapping("/api/bookings/staff/{staffUserId}/review-info")
    List<BookingReviewInfoResponseDTO> getStaffReviewBookings(
            @PathVariable Long staffUserId);
}
