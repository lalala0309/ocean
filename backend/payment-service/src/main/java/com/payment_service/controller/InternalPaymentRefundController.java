package com.payment_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.payment_service.entity.PaymentRefund;
import com.payment_service.service.PaymentRefundService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/internal/payment-refunds")
@RequiredArgsConstructor
public class InternalPaymentRefundController {

    private final PaymentRefundService paymentRefundService;

    @PostMapping("/payment/{paymentId}")
    public ResponseEntity<PaymentRefund> createRefund(
            @PathVariable Long paymentId) {

        return ResponseEntity.ok(
                paymentRefundService.createRefund(paymentId));
    }
}