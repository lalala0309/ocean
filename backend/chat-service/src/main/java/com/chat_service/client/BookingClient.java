package com.chat_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import com.chat_service.dto.client.booking.BookingChatInfoResponse;
import com.chat_service.dto.client.booking.BookingChatPermissionResponse;

@FeignClient(name = "BOOKING-SERVICE")
public interface BookingClient {

    @GetMapping("/api/bookings/internal/chat/{bookingId}/chat-info")
    BookingChatInfoResponse getBookingChatInfo(
            @PathVariable("bookingId") Long bookingId);

    @GetMapping("/api/bookings/internal/chat/{bookingId}/chat-permission")
    BookingChatPermissionResponse checkChatPermission(
            @PathVariable("bookingId") Long bookingId,
            @RequestParam("customerId") Long customerId,
            @RequestParam("staffUserId") Long staffUserId);
}
