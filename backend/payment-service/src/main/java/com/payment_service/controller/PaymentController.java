package com.payment_service.controller;

import com.payment_service.dto.PaymentQrResponseDTO;
import com.payment_service.service.PaymentService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/booking/{bookingId}/repay")
    public ResponseEntity<PaymentQrResponseDTO> repay(
            @PathVariable Long bookingId
    ) {
        PaymentQrResponseDTO response =
                paymentService.repay(bookingId);

        return ResponseEntity.ok(response);
    }
}