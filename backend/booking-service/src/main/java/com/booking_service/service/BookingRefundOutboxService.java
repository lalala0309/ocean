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

        boolean isSepay =
                "SEPAY".equalsIgnoreCase(
                        booking.getPaymentMethod()
                );

        boolean isPaid =
                booking.getPaymentStatus() == PaymentStatus.PAID;

        if (!isSepay || !isPaid) {
            return;
        }

        boolean customerCancelled =
                "CUSTOMER_CANCELLED".equals(reason)
                && booking.getStatus() == BookingStatus.CANCELLED;

        boolean providerRejected =
                "PROVIDER_REJECTED".equals(reason)
                && booking.getStatus() == BookingStatus.REJECTED;

        boolean providerCancelled =
                "PROVIDER_CANCELLED".equals(reason)
                && booking.getStatus() == BookingStatus.CANCELLED;

        if (!customerCancelled && !providerRejected && !providerCancelled) {
            throw new IllegalStateException(
                    "Lý do hoàn tiền không khớp trạng thái Booking."
            );
        }

        var existing = repository.findByBookingId(
                booking.getBookingId()
        );

        if (existing.isPresent()) {

            if (!reason.equals(existing.get().getReason())) {
                throw new IllegalStateException(
                        "Booking đã có yêu cầu hoàn tiền với lý do khác."
                );
            }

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