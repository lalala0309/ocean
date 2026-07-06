package com.booking_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.booking_service.dto.chat.BookingChatInfoResponseDTO;
import com.booking_service.dto.chat.BookingChatPermissionResponseDTO;
import com.booking_service.service.BookingChatInfoService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/bookings/internal/chat")
@RequiredArgsConstructor
public class BookingChatInfoController {

    private final BookingChatInfoService bookingChatInfoService;

    @GetMapping("/{bookingId}/chat-info")
    public ResponseEntity<BookingChatInfoResponseDTO> getBookingChatInfo(
            @PathVariable Long bookingId) {

        return ResponseEntity.ok(
                bookingChatInfoService.getBookingChatInfo(bookingId));
    }

    @GetMapping("/{bookingId}/chat-permission")
    public ResponseEntity<BookingChatPermissionResponseDTO> checkChatPermission(
            @PathVariable Long bookingId,
            @RequestParam Long customerId,
            @RequestParam Long staffUserId) {

        return ResponseEntity.ok(
                bookingChatInfoService.checkChatPermission(
                        bookingId,
                        customerId,
                        staffUserId));
    }
}
