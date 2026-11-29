
package com.booking_service.controller;

import com.booking_service.dto.payment.BookingRefundVerificationDTO;
import com.booking_service.dto.payment.UpdatePaymentStatusRequestDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingRefundOutbox;
import com.booking_service.repository.BookingRepository;
import com.booking_service.repository.BookingRefundOutboxRepository;
import com.booking_service.service.BookingService;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Set;

@RestController
@RequestMapping("/api/bookings/internal")
@RequiredArgsConstructor
public class BookingInternalPaymentController {

    private final BookingService bookingService;
    private final BookingRepository bookingRepository;
    private final BookingRefundOutboxRepository refundOutboxRepository;

    @Value("${internal.service-key}")
    private String internalServiceKey;

    private static final Set<String> VALID_OUTBOX_STATUSES =
            Set.of("PENDING", "PROCESSING", "SENT");

    // =========================================================
    // 1. PAYMENT STATUS SYNC - GIU NGUYEN API CU
    // =========================================================

    /**
     * PAYMENT-SERVICE dong bo trang thai thanh toan
     * sang BOOKING-SERVICE.
     */
    @PutMapping("/{bookingId}/payment-status")
    public ResponseEntity<Booking> updatePaymentStatus(
            @PathVariable Long bookingId,
            @RequestBody UpdatePaymentStatusRequestDTO request
    ) {

        Booking booking = bookingService.updatePaymentStatus(
                bookingId,
                request.getPaymentStatus()
        );

        return ResponseEntity.ok(booking);
    }

    // =========================================================
    // 2. VERIFY INTERNAL SERVICE KEY
    // =========================================================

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
                    "Internal service key khong hop le."
            );
        }
    }

    // =========================================================
    // 3. REFUND VERIFICATION API
    // =========================================================

    /**
     * PAYMENT-SERVICE goi API nay de xac minh
     * Booking truoc khi tao PaymentRefund.
     *
     * Endpoint:
     * GET /api/bookings/internal/refund-verification/{bookingId}
     *
     * Chi cho phep:
     * - Booking da CANCELLED hoac REJECTED.
     * - Booking su dung SEPAY va da PAID.
     * - Co Refund Outbox hop le.
     * - Customer cua Outbox khop voi Booking.
     * - Reason khop voi trang thai Booking.
     *
     * API chi doc du lieu, khong thay doi Booking.
     */
    @GetMapping("/refund-verification/{bookingId}")
public ResponseEntity<BookingRefundVerificationDTO> verifyRefund(
        @PathVariable Long bookingId,
        @RequestHeader(
                value = "X-Internal-Service-Key",
                required = false
        ) String providedKey
) {

    System.out.println(
            "[REFUND-VERIFY] START bookingId=" + bookingId
    );

    try {
        System.out.println("[REFUND-VERIFY] STEP 1: Checking key");
        requireInternalKey(providedKey);

        System.out.println("[REFUND-VERIFY] STEP 2: Loading Booking");

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Booking not found"
                ));

        System.out.println("[REFUND-VERIFY] STEP 3: Loading Outbox");

        BookingRefundOutbox outbox =
                refundOutboxRepository.findByBookingId(bookingId)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                "Refund Outbox not found"
                        ));

        System.out.println("[REFUND-VERIFY] STEP 4: Validating data");

        if (booking.getCustomerId() == null
                || !booking.getCustomerId().equals(outbox.getCustomerId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Outbox customer does not match Booking"
            );
        }

        String status = booking.getStatus() == null
                ? null : booking.getStatus().name();

        String reason = outbox.getReason();

        String cancellationReason = booking.getCancellationReason();

        boolean customerCancelled =
                "CANCELLED".equals(status)
                        && "CUSTOMER_CANCELLED".equals(reason)
                        && "CUSTOMER_CANCELLED".equals(cancellationReason);

        boolean providerRejected =
                "REJECTED".equals(status)
                        && "PROVIDER_REJECTED".equals(reason);

        boolean providerResponseTimeout =
                "CANCELLED".equals(status)
                        && "PROVIDER_RESPONSE_TIMEOUT".equals(reason)
                        && "PROVIDER_RESPONSE_TIMEOUT".equals(cancellationReason);

        boolean validReason =
                customerCancelled
                        || providerRejected
                        || providerResponseTimeout;

        if (!validReason) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Invalid refund reason for Booking status"
            );
        }

        if (outbox.getStatus() == null
                || !java.util.Set.of(
                        "PENDING", "PROCESSING", "SENT"
                ).contains(outbox.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Invalid Refund Outbox status"
            );
        }

        String paymentMethod = booking.getPaymentMethod() == null
                ? null : booking.getPaymentMethod().toString();

        String paymentStatus = booking.getPaymentStatus() == null
                ? null : booking.getPaymentStatus().toString();

        if (!"SEPAY".equalsIgnoreCase(paymentMethod)
                || !"PAID".equalsIgnoreCase(paymentStatus)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Booking payment is not eligible for refund"
            );
        }

        System.out.println("[REFUND-VERIFY] STEP 5: Returning DTO");

        BookingRefundVerificationDTO response =
                new BookingRefundVerificationDTO(
                        booking.getBookingId(),
                        booking.getCustomerId(),
                        status,
                        paymentMethod,
                        paymentStatus,
                        reason
                );

        System.out.println("[REFUND-VERIFY] SUCCESS");

        return ResponseEntity.ok(response);

    } catch (Exception exception) {

        System.err.println(
                "[REFUND-VERIFY] FAILED bookingId=" + bookingId
        );

        exception.printStackTrace();

        throw exception;
    }
}
}
