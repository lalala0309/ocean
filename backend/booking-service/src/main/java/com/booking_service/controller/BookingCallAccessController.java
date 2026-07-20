package com.booking_service.controller;

import com.booking_service.dto.BookingCallAccessResponseDTO;
import com.booking_service.service.BookingCallAccessService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingCallAccessController {

    private final BookingCallAccessService
            bookingCallAccessService;

    @GetMapping("/{bookingId}/call-access")
    public ResponseEntity<
            BookingCallAccessResponseDTO
            >
    getCallAccess(
            @PathVariable
            Long bookingId
    ) {
        BookingCallAccessResponseDTO responseDTO =
                bookingCallAccessService
                        .getCallAccess(
                                bookingId
                        );

        return ResponseEntity.ok(
                responseDTO
        );
    }
}