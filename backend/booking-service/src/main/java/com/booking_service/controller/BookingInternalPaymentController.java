package com.booking_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.booking_service.dto.payment.UpdatePaymentStatusRequestDTO;
import com.booking_service.entity.Booking;
import com.booking_service.service.BookingService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/bookings/internal")
@RequiredArgsConstructor
public class BookingInternalPaymentController {

    private final BookingService bookingService;

    /**
     * Payment Service đồng bộ trạng thái thanh toán
     * sang Booking Service.
     */
    @PutMapping("/{bookingId}/payment-status")
    public ResponseEntity<Booking> updatePaymentStatus(
            @PathVariable Long bookingId,
            @RequestBody UpdatePaymentStatusRequestDTO request
    ) {
        Booking booking = bookingService.updatePaymentStatus(
                bookingId,
                request.getPaymentStatus()
        );

        return ResponseEntity.ok(booking);
    }
}