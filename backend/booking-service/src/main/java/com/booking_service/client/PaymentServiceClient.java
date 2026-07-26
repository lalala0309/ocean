package com.booking_service.client;

import com.booking_service.dto.payment.CreatePaymentRequestDTO;
import com.booking_service.dto.payment.CreatePaymentResponseDTO;
import com.booking_service.dto.payment.PaymentDetailResponseDTO;
import com.booking_service.dto.payment.PaymentQrResponseDTO;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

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

    @PostMapping("/internal/payment-refunds/payment/{paymentId}")
    void createRefund(
                @PathVariable("paymentId") Long paymentId
    );
}