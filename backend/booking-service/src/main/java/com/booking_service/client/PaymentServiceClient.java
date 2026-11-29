package com.booking_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;

import com.booking_service.dto.payment.CreatePaymentRequestDTO;
import com.booking_service.dto.payment.CreatePaymentResponseDTO;
import com.booking_service.dto.payment.PaymentDetailResponseDTO;
import com.booking_service.dto.payment.PaymentQrResponseDTO;

/** Client giao tiếp nội bộ với Payment Service. */
@FeignClient(name = "PAYMENT-SERVICE")
public interface PaymentServiceClient {

    // =====================================================
    // PAYMENT - TẠO VÀ TRA CỨU THANH TOÁN
    // =====================================================

    @PostMapping("/internal/payments")
    CreatePaymentResponseDTO createPayment(
            @RequestBody CreatePaymentRequestDTO request);

    @GetMapping("/internal/payments/booking/{bookingId}")
    PaymentDetailResponseDTO getPaymentByBookingId(
            @PathVariable("bookingId") Long bookingId);

    @GetMapping("/internal/payments/booking/{bookingId}/qr")
    PaymentQrResponseDTO getPaymentQrByBookingId(
            @PathVariable("bookingId") Long bookingId);

    // =====================================================
    // REFUND - HOÀN TIỀN
    // =====================================================

    /** API cũ, giữ tương thích với các nơi gọi hiện tại. */
    @PostMapping("/internal/payment-refunds/payment/{paymentId}")
    void createRefund(
            @PathVariable("paymentId") Long paymentId);

    /** Worker hoàn tiền theo booking và lý do. */
    @PostMapping("/internal/payment-refunds/booking/{bookingId}")
    void createRefundForBooking(
            @PathVariable("bookingId") Long bookingId,
            @RequestParam("reason") String reason,
            @RequestHeader("X-Internal-Service-Key") String internalKey);

    // =====================================================
    // PAYOUT - QUYẾT TOÁN PROVIDER
    // =====================================================

    @PostMapping("/internal/provider-payouts/booking/{bookingId}")
    void createProviderPayoutForBooking(
            @PathVariable("bookingId") Long bookingId,
            @RequestHeader("X-Internal-Service-Key") String internalKey);

    // =====================================================
    // CASH - XÁC NHẬN THANH TOÁN KHI HOÀN THÀNH
    // =====================================================

    @PutMapping("/internal/payments/booking/{bookingId}/cash-paid")
    void confirmCashPayment(
            @PathVariable("bookingId") Long bookingId,
            @RequestHeader("X-Internal-Service-Key") String internalServiceKey);
}
