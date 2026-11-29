package com.booking_service.client;

import com.booking_service.dto.payment.CreatePaymentRequestDTO;
import com.booking_service.dto.payment.CreatePaymentResponseDTO;
import com.booking_service.dto.payment.PaymentDetailResponseDTO;
import com.booking_service.dto.payment.PaymentQrResponseDTO;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

@FeignClient(name = "PAYMENT-SERVICE")
public interface PaymentServiceClient {

    @PostMapping("/internal/payments")
    CreatePaymentResponseDTO createPayment(
            @RequestBody CreatePaymentRequestDTO request
    );

    @GetMapping("/internal/payments/booking/{bookingId}")
    PaymentDetailResponseDTO getPaymentByBookingId(
            @PathVariable("bookingId") Long bookingId
    );

    @GetMapping("/internal/payments/booking/{bookingId}/qr")
    PaymentQrResponseDTO getPaymentQrByBookingId(
            @PathVariable("bookingId") Long bookingId
    );

    // API cũ: giữ lại để không làm lỗi code đang sử dụng.
    @PostMapping("/internal/payment-refunds/payment/{paymentId}")
    void createRefund(
            @PathVariable("paymentId") Long paymentId
    );

    // API mới: worker gọi theo Booking và nguyên nhân.
    @PostMapping("/internal/payment-refunds/booking/{bookingId}")
    void createRefundForBooking(
            @PathVariable("bookingId") Long bookingId,
            @RequestParam("reason") String reason,
            @RequestHeader("X-Internal-Service-Key") String internalKey
    );

    // =====================================================
        // CONFIRM CASH PAYMENT WHEN BOOKING COMPLETED
        // =====================================================

        @PutMapping("/internal/payments/booking/{bookingId}/cash-paid")
        void confirmCashPayment(

                @PathVariable("bookingId")
                Long bookingId,

                @RequestHeader("X-Internal-Service-Key")
                String internalServiceKey
        );
}