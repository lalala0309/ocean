
package com.booking_service.service;

import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingRefundOutbox;
import com.booking_service.entity.BookingStatus;
import com.booking_service.entity.PaymentStatus;
import com.booking_service.repository.BookingRefundOutboxRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class BookingRefundOutboxService {

    private final BookingRefundOutboxRepository repository;

    @Transactional(propagation = Propagation.MANDATORY)
    public void enqueue(
            Booking booking,
            String reason
    ) {

        if (booking == null || booking.getBookingId() == null) {
            throw new IllegalArgumentException(
                    "Booking không hợp lệ."
            );
        }

        // Chỉ hoàn tiền cho Booking đã thanh toán SePay.
        boolean isSepay =
                "SEPAY".equalsIgnoreCase(
                        booking.getPaymentMethod()
                );

        boolean isPaid =
                booking.getPaymentStatus() == PaymentStatus.PAID;

        if (!isSepay || !isPaid) {
            return;
        }

        // 1. Khách chủ động hủy đơn.
        boolean customerCancelled =
                "CUSTOMER_CANCELLED".equals(reason)
                && booking.getStatus() == BookingStatus.CANCELLED
                && "CUSTOMER_CANCELLED".equals(
                        booking.getCancellationReason()
                );

        // 2. Provider chủ động từ chối đơn.
        boolean providerRejected =
                "PROVIDER_REJECTED".equals(reason)
                && booking.getStatus() == BookingStatus.REJECTED;

        // 3. Hệ thống tự hủy do Provider không phản hồi.
        boolean providerResponseTimeout =
                "PROVIDER_RESPONSE_TIMEOUT".equals(reason)
                && booking.getStatus() == BookingStatus.CANCELLED
                && "PROVIDER_RESPONSE_TIMEOUT".equals(
                        booking.getCancellationReason()
                );

        boolean providerLate =
                "PROVIDER_LATE".equals(reason)
                && booking.getStatus() == BookingStatus.CANCELLED
                && "PROVIDER_LATE".equals(
                        booking.getCancellationReason()
                );


        if (!customerCancelled
                && !providerRejected
                && !providerResponseTimeout
                && !providerLate) {

        throw new IllegalStateException(
                "Lý do hoàn tiền không khớp trạng thái Booking."
        );
        }


        // Kiểm tra yêu cầu hoàn tiền đã tồn tại.
        var existing = repository.findByBookingId(
                booking.getBookingId()
        );

        if (existing.isPresent()) {

            if (!reason.equals(existing.get().getReason())) {
                throw new IllegalStateException(
                        "Booking đã có yêu cầu hoàn tiền với lý do khác."
                );
            }

            // Không tạo Refund Outbox trùng.
            return;
        }

        LocalDateTime now = LocalDateTime.now();

        BookingRefundOutbox outbox =
                BookingRefundOutbox.builder()
                        .bookingId(booking.getBookingId())
                        .customerId(booking.getCustomerId())
                        .reason(reason)
                        .status("PENDING")
                        .retryCount(0)
                        .nextAttemptAt(now)
                        .createdAt(now)
                        .build();

        repository.save(outbox);
    }
}
