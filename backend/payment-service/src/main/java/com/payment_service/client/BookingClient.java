package com.payment_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.payment_service.dto.UpdateBookingPaymentStatusRequestDTO;

@FeignClient(name = "BOOKING-SERVICE")
public interface BookingClient {

    /**
     * Endpoint cũ đang dùng cho webhook PAID.
     * Giữ nguyên để không ảnh hưởng luồng thanh toán hiện tại.
     */
    @PutMapping("/api/bookings/internal/{bookingId}/payment-paid")
    void markPaymentPaid(
            @PathVariable("bookingId") Long bookingId
    );

    /**
     * Endpoint tổng quát để đồng bộ EXPIRED,
     * FAILED, REFUNDED và các trạng thái khác.
     */
    @PutMapping("/api/bookings/internal/{bookingId}/payment-status")
    void updatePaymentStatus(
            @PathVariable("bookingId") Long bookingId,
            @RequestBody UpdateBookingPaymentStatusRequestDTO request
    );
}