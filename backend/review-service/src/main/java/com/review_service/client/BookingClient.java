package com.review_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

import com.review_service.dto.booking.BookingInfoResponseDTO;
import com.review_service.dto.booking.BookingReviewInfoResponseDTO;
import com.review_service.dto.booking.ReviewCreatedNotificationRequestDTO;

@FeignClient(name = "BOOKING-SERVICE")
public interface BookingClient {

    @GetMapping("/api/bookings/{bookingId}")
    BookingInfoResponseDTO getBookingDetail(@PathVariable Long bookingId);

    @GetMapping("/api/bookings/staff/{staffUserId}/review-info")
    List<BookingReviewInfoResponseDTO> getStaffReviewBookings(
            @PathVariable Long staffUserId);

    @PostMapping("/internal/bookings/{bookingId}/notifications/review-created")
    void notifyReviewCreated(
            @PathVariable("bookingId") Long bookingId,
            @RequestHeader("X-Internal-Service-Key") String internalServiceKey,
            @RequestBody ReviewCreatedNotificationRequestDTO request);
}



