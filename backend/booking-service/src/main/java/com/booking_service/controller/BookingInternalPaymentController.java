package com.booking_service.controller;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.booking_service.dto.payment.BookingRefundVerificationDTO;
import com.booking_service.dto.payment.UpdatePaymentStatusRequestDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingRefundOutbox;
import com.booking_service.repository.BookingRefundOutboxRepository;
import com.booking_service.repository.BookingRepository;
import com.booking_service.service.BookingService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/bookings/internal")
@RequiredArgsConstructor
public class BookingInternalPaymentController {

    private final BookingService bookingService;
    private final BookingRepository bookingRepository;
    private final BookingRefundOutboxRepository refundOutboxRepository;

    /** Khóa xác thực nội bộ, cấp từ ENV. */
    @Value("${internal.service-key}")
    private String internalServiceKey;

    private static final Set<String> VALID_OUTBOX_STATUSES = Set.of("PENDING", "PROCESSING", "SENT");

    // =====================================================
    // PAYMENT STATUS SYNC - GIỮ API HIỆN TẠI
    // =====================================================

    @PutMapping("/{bookingId}/payment-status")
    public ResponseEntity<Booking> updatePaymentStatus(
            @PathVariable Long bookingId,
            @RequestBody UpdatePaymentStatusRequestDTO request) {
        return ResponseEntity.ok(bookingService.updatePaymentStatus(
                bookingId,
                request.getPaymentStatus()));
    }

    /** So sánh khóa xác thực nội bộ. */
    private void requireInternalKey(String providedKey) {
        if (internalServiceKey == null || internalServiceKey.isBlank()
                || providedKey == null || providedKey.isBlank()
                || !MessageDigest.isEqual(
                        internalServiceKey.getBytes(StandardCharsets.UTF_8),
                        providedKey.getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Internal service key khong hop le.");
        }
    }

    // =====================================================
    // REFUND VERIFICATION - CHỈ ĐỌC DỮ LIỆU
    // =====================================================

    /** Xác minh booking và outbox trước khi Payment Service tạo hoàn tiền. */
    @GetMapping("/refund-verification/{bookingId}")
    public ResponseEntity<BookingRefundVerificationDTO> verifyRefund(
            @PathVariable Long bookingId,
            @RequestHeader(value = "X-Internal-Service-Key", required = false) String providedKey) {
        // 1. Xác thực và tải dữ liệu.
        requireInternalKey(providedKey);
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Booking not found"));
        BookingRefundOutbox outbox = refundOutboxRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT, "Refund Outbox not found"));

        // 2. Kiểm tra chủ sở hữu.
        if (booking.getCustomerId() == null
                || !booking.getCustomerId().equals(outbox.getCustomerId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Outbox customer does not match Booking");
        }

        // 3. Đồng bộ năm lý do với BookingRefundOutboxService.
        String status = booking.getStatus() == null ? null : booking.getStatus().name();
        String reason = outbox.getReason();
        String cancellationReason = booking.getCancellationReason();

        boolean customerCancelled = "CANCELLED".equals(status)
                && "CUSTOMER_CANCELLED".equals(reason)
                && "CUSTOMER_CANCELLED".equals(cancellationReason);
        boolean providerRejected = "REJECTED".equals(status)
                && "PROVIDER_REJECTED".equals(reason);
        boolean providerCancelled = "CANCELLED".equals(status)
                && "PROVIDER_CANCELLED".equals(reason);
        boolean providerResponseTimeout = "CANCELLED".equals(status)
                && "PROVIDER_RESPONSE_TIMEOUT".equals(reason)
                && "PROVIDER_RESPONSE_TIMEOUT".equals(cancellationReason);
        boolean providerLate = "CANCELLED".equals(status)
                && "PROVIDER_LATE".equals(reason)
                && "PROVIDER_LATE".equals(cancellationReason);

        if (!customerCancelled && !providerRejected && !providerCancelled
                && !providerResponseTimeout && !providerLate) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Invalid refund reason for Booking status");
        }

        // 4. Kiểm tra outbox và trạng thái thanh toán.
        if (outbox.getStatus() == null || !VALID_OUTBOX_STATUSES.contains(outbox.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Invalid Refund Outbox status");
        }
        String paymentMethod = booking.getPaymentMethod() == null
                ? null
                : booking.getPaymentMethod().toString();
        String paymentStatus = booking.getPaymentStatus() == null
                ? null
                : booking.getPaymentStatus().toString();
        if (!"SEPAY".equalsIgnoreCase(paymentMethod)
                || !"PAID".equalsIgnoreCase(paymentStatus)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Booking payment is not eligible for refund");
        }

        // 5. Trả DTO xác minh, không cập nhật booking.
        return ResponseEntity.ok(new BookingRefundVerificationDTO(
                booking.getBookingId(), booking.getCustomerId(), status,
                paymentMethod, paymentStatus, reason));
    }
}
