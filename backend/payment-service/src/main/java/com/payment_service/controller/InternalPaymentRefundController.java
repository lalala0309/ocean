
package com.payment_service.controller;

import com.payment_service.client.BookingRefundVerificationClient;
import com.payment_service.dto.BookingRefundVerificationDTO;
import com.payment_service.entity.Payment;
import com.payment_service.entity.PaymentRefund;
import com.payment_service.enums.PaymentMethod;
import com.payment_service.repository.PaymentRepository;
import com.payment_service.service.PaymentRefundService;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@RestController
@RequestMapping("/internal/payment-refunds")
@RequiredArgsConstructor
public class InternalPaymentRefundController {

    private final PaymentRefundService paymentRefundService;
    private final PaymentRepository paymentRepository;

    private final BookingRefundVerificationClient
            bookingVerificationClient;

    // =====================================================
    // PAYMENT INTERNAL KEY
    // =====================================================
    //
    // Dung de xac thuc request:
    // BOOKING-SERVICE -> PAYMENT-SERVICE
    //
    // Giu nguyen cau hinh cu.
    // =====================================================

    @Value("${internal.service-key}")
    private String internalServiceKey;

    // =====================================================
    // BOOKING INTERNAL KEY
    // =====================================================
    //
    // Dung khi goi:
    // PAYMENT-SERVICE -> BOOKING-SERVICE
    //
    // Khong dung Payment key de goi Booking.
    // =====================================================

    @Value("${internal.booking-service-key}")
    private String bookingInternalServiceKey;

    // =====================================================
    // VALIDATE INCOMING PAYMENT INTERNAL KEY
    // =====================================================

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

    // =====================================================
    // REFUND BY BOOKING
    // =====================================================

    @PostMapping("/booking/{bookingId}")
    public ResponseEntity<PaymentRefund> createByBooking(
            @PathVariable Long bookingId,

            @RequestParam String reason,

            @RequestHeader(
                    value = "X-Internal-Service-Key",
                    required = false
            )
            String providedKey
    ) {

        // =================================================
        // 1. VERIFY REQUEST FROM BOOKING-SERVICE
        // =================================================

       
        System.out.println(
                "[PAYMENT REFUND] Received request bookingId="
                        + bookingId
                        + ", reason="
                        + reason
        );

        System.out.println(
                "[PAYMENT REFUND] Internal key provided="
                        + (providedKey != null && !providedKey.isBlank())
        );
        requireInternalKey(providedKey);
                System.out.println(
                "[PAYMENT REFUND] Incoming internal key VERIFIED"
        );

        // =================================================
        // 2. VALIDATE REFUND REASON
        // =================================================

       if (!"CUSTOMER_CANCELLED".equals(reason)
                && !"PROVIDER_REJECTED".equals(reason)
                && !"PROVIDER_RESPONSE_TIMEOUT".equals(reason)
                && !"PROVIDER_LATE".equals(reason)) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Lý do hoàn tiền không hợp lệ."
        );
        }

        // =================================================
        // 3. VERIFY BOOKING THROUGH EUREKA + FEIGN
        // =================================================

        BookingRefundVerificationDTO booking =
                bookingVerificationClient.verify(
                        bookingId,
                        bookingInternalServiceKey
                );

        System.out.println(
                "[PAYMENT REFUND] Booking verification SUCCESS: "
                        + bookingId
        );

        if (booking == null
                || !bookingId.equals(booking.bookingId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Không xác minh được Booking."
            );
        }

        if (booking.refundReason() == null
                || !reason.equals(booking.refundReason())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Lý do hoàn tiền không khớp Refund Outbox."
            );
        }

        // =================================================
        // 4. VALIDATE BOOKING STATUS
        // =================================================


        boolean customerCancelled =
                "CUSTOMER_CANCELLED".equals(reason)
                        && "CANCELLED".equals(
                                booking.bookingStatus()
                        );

        boolean providerRejected =
                "PROVIDER_REJECTED".equals(reason)
                        && "REJECTED".equals(
                                booking.bookingStatus()
                        );

        boolean providerResponseTimeout =
                "PROVIDER_RESPONSE_TIMEOUT".equals(reason)
                        && "CANCELLED".equals(
                                booking.bookingStatus()
                        );
        boolean providerLate =
                "PROVIDER_LATE".equals(reason)
                && "CANCELLED".equals(booking.bookingStatus());

        if (!customerCancelled
                && !providerRejected
                && !providerResponseTimeout
                && !providerLate) {

        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Booking chưa ở trạng thái được hoàn tiền."
        );
        }


        // =================================================
        // 5. VERIFY BOOKING PAYMENT
        // =================================================

        if (!"SEPAY".equalsIgnoreCase(
                    booking.paymentMethod()
                )
                || !"PAID".equalsIgnoreCase(
                    booking.paymentStatus()
                )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Booking không có thanh toán SePay PAID."
            );
        }

        // =================================================
        // 6. FIND PAYMENT
        // =================================================

        Payment payment = paymentRepository
                .findByBookingId(bookingId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Không tìm thấy Payment."
                        )
                );

        // =================================================
        // 7. VERIFY CUSTOMER
        // =================================================

        if (payment.getCustomerId() == null
                || !payment.getCustomerId().equals(
                        booking.customerId()
                )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Customer của Payment không khớp Booking."
            );
        }

        // =================================================
        // 8. VERIFY PAYMENT METHOD
        // =================================================

        if (payment.getPaymentMethod() != PaymentMethod.SEPAY) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Payment không sử dụng SePay."
            );
        }

        // =================================================
        // 9. CREATE REFUND IDEMPOTENTLY
        // =================================================
        //
        // PaymentRefundService.createRefund():
        //
        // - Check Refund da ton tai.
        // - Khong tao Refund trung.
        // - Tao PaymentRefund PENDING.
        // - Chuyen Payment sang REFUND_PENDING.
        //
        // Khong goi SePay truc tiep tai Controller.
        // =================================================

        PaymentRefund refund =
                paymentRefundService.createRefund(
                        payment.getPaymentId()
                );

        return ResponseEntity.ok(refund);
    }

    // =====================================================
    // LEGACY REFUND ENDPOINT
    // =====================================================

    @PostMapping("/payment/{paymentId}")
    public ResponseEntity<Void> legacyCreateRefund(
            @PathVariable Long paymentId
    ) {

        throw new ResponseStatusException(
                HttpStatus.GONE,
                "API cũ đã ngừng. "
                        + "Sử dụng API Refund theo Booking."
        );
    }
}
