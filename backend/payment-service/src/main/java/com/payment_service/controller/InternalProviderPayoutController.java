package com.payment_service.controller;

import com.payment_service.entity.ProviderPayout;
import com.payment_service.service.ProviderPayoutService;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@RestController
@RequestMapping("/internal/provider-payouts")
@RequiredArgsConstructor
public class InternalProviderPayoutController {

    private final ProviderPayoutService providerPayoutService;

    // Cùng khóa với luồng hoàn tiền:
    // BOOKING-SERVICE -> PAYMENT-SERVICE
    @Value("${internal.service-key}")
    private String internalServiceKey;

    private void requireInternalKey(String provided) {

        if (internalServiceKey == null
                || internalServiceKey.isBlank()
                || provided == null
                || !MessageDigest.isEqual(
                        internalServiceKey.getBytes(
                                StandardCharsets.UTF_8
                        ),
                        provided.getBytes(
                                StandardCharsets.UTF_8
                        )
                )) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Internal service key không hợp lệ."
            );
        }
    }

    /**
     * Booking-service gọi khi đơn đã hoàn thành.
     *
     * 200: đã tạo payout (hoặc đã có sẵn).
     * 204: đơn không cần payout (ví dụ tiền mặt).
     */
    @PostMapping("/booking/{bookingId}")
    public ResponseEntity<ProviderPayout> createByBooking(
            @PathVariable Long bookingId,

            @RequestHeader(
                    value = "X-Internal-Service-Key",
                    required = false
            )
            String providedKey
    ) {

        requireInternalKey(providedKey);

        ProviderPayout payout =
                providerPayoutService.createForBooking(bookingId);

        if (payout == null) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.ok(payout);
    }
}