
package com.payment_service.controller;

import com.payment_service.client.CustomerDeletionOperationClient;

import com.payment_service.dto.CreatePaymentRequestDTO;
import com.payment_service.dto.CreatePaymentResponseDTO;
import com.payment_service.dto.PaymentDetailResponseDTO;
import com.payment_service.dto.PaymentQrResponseDTO;

import com.payment_service.service.PaymentService;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.UUID;

@RestController
@RequestMapping("/internal/payments")
@RequiredArgsConstructor
public class InternalPaymentController {

    private final PaymentService paymentService;

    private final CustomerDeletionOperationClient
            customerDeletionOperationClient;

    @Value("${ocean.deletion.internal-token}")
    private String accountDeletionInternalToken;

    @Value("${internal.service-key}")
    private String internalServiceKey;

    @PostMapping
    public ResponseEntity<CreatePaymentResponseDTO> createPayment(
            @RequestBody CreatePaymentRequestDTO request
    ) {
        if (request == null
                || request.getCustomerId() == null
                || request.getCustomerId() <= 0) {
            throw new org.springframework.web.server.ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Customer ID không hợp lệ."
            );
        }

        String operationId = UUID.randomUUID().toString();

        /*
         * Bảo vệ việc tạo Payment mới.
         * Không áp dụng cho webhook hoặc refund.
         */
        customerDeletionOperationClient.begin(
                operationId,
                request.getCustomerId(),
                accountDeletionInternalToken
        );

        try {
            CreatePaymentResponseDTO response =
                    paymentService.createPayment(request);

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(response);

        } finally {
            customerDeletionOperationClient.finish(
                    operationId,
                    accountDeletionInternalToken
            );
        }
    }

    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<PaymentDetailResponseDTO>
    getPaymentByBookingId(@PathVariable Long bookingId) {

        PaymentDetailResponseDTO response =
                paymentService.getPaymentByBookingId(bookingId);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/booking/{bookingId}/qr")
    public ResponseEntity<PaymentQrResponseDTO>
    getPaymentQrByBookingId(@PathVariable Long bookingId) {

        PaymentQrResponseDTO response =
                paymentService.getPaymentQrByBookingId(bookingId);

        return ResponseEntity.ok(response);
    }

    // =====================================================
        // CONFIRM CASH PAYMENT
        // =====================================================

        @PutMapping("/booking/{bookingId}/cash-paid")
        public ResponseEntity<Void> confirmCashPayment(

                @PathVariable Long bookingId,

                @RequestHeader(
                        value = "X-Internal-Service-Key",
                        required = false
                )
                String providedKey
        ) {

        requireInternalKey(providedKey);

        paymentService.confirmCashPayment(bookingId);

        return ResponseEntity.noContent().build();
        }

        // =====================================================
        // VALIDATE INTERNAL SERVICE KEY
        // =====================================================

        private void requireInternalKey(String providedKey) {

        if (internalServiceKey == null
                || internalServiceKey.isBlank()
                || providedKey == null
                || providedKey.isBlank()
                || !MessageDigest.isEqual(
                        internalServiceKey.getBytes(
                                StandardCharsets.UTF_8
                        ),
                        providedKey.getBytes(
                                StandardCharsets.UTF_8
                        )
                )) {

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Internal service key không hợp lệ."
                );
        }
        }
}
