package com.payment_service.service;

import com.payment_service.dto.CreatePaymentRequestDTO;
import com.payment_service.dto.CreatePaymentResponseDTO;
import com.payment_service.dto.PaymentDetailResponseDTO;
import com.payment_service.dto.PaymentQrResponseDTO;
import com.payment_service.entity.Payment;

public interface PaymentService {

    CreatePaymentResponseDTO createPayment(
            CreatePaymentRequestDTO request
    );

    PaymentDetailResponseDTO getPaymentByBookingId(
            Long bookingId
    );

    PaymentQrResponseDTO getPaymentQrByBookingId(
            Long bookingId
    );

    PaymentQrResponseDTO repay(
            Long bookingId
    );

    void expirePayment(
            Payment payment
    );

    // Xác nhận thanh toán tiền mặt khi Booking hoàn thành.
    void confirmCashPayment(
            Long bookingId
    );
}