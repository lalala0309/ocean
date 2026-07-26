package com.payment_service.controller;

import com.payment_service.dto.CreatePaymentRequestDTO;
import com.payment_service.dto.CreatePaymentResponseDTO;
import com.payment_service.dto.PaymentDetailResponseDTO;
import com.payment_service.dto.PaymentQrResponseDTO;

import com.payment_service.service.PaymentService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/internal/payments")
@RequiredArgsConstructor
public class InternalPaymentController {

    private final PaymentService paymentService;

    @PostMapping
    public ResponseEntity<CreatePaymentResponseDTO> createPayment(
            @RequestBody CreatePaymentRequestDTO request
    ) {
        CreatePaymentResponseDTO response =
                paymentService.createPayment(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<PaymentDetailResponseDTO> getPaymentByBookingId(
            @PathVariable Long bookingId
    ) {

        PaymentDetailResponseDTO response =
                paymentService.getPaymentByBookingId(bookingId);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/booking/{bookingId}/qr")
    public ResponseEntity<PaymentQrResponseDTO> getPaymentQrByBookingId(
            @PathVariable Long bookingId
    ) {

        PaymentQrResponseDTO response =
                paymentService.getPaymentQrByBookingId(bookingId);

        return ResponseEntity.ok(response);
    }
}