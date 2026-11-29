package com.booking_service.service;

import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingPayoutOutbox;
import com.booking_service.entity.BookingStatus;
import com.booking_service.entity.PaymentStatus;
import com.booking_service.repository.BookingPayoutOutboxRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class BookingPayoutOutboxService {

    private final BookingPayoutOutboxRepository repository;
        
    // Dùng chung công tắc với worker. Mặc định TẮT.
    @Value("${booking.payout-outbox.enabled:false}")
    private boolean enabled;

    /**
     * Ghi yêu cầu "trả tiền cho provider" khi đơn hoàn thành.
     *
     * Phải được gọi bên trong giao dịch đang chạy
     * (cùng giao dịch hoàn thành đơn).
     *
     * Chỉ tạo cho đơn SEPAY đã PAID hoặc đơn tiền mặt (CASH/COD).
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void enqueue(Booking booking) {

        if (!enabled) {
            return;
        }

        if (booking == null || booking.getBookingId() == null) {
            throw new IllegalArgumentException(
                    "Booking không hợp lệ."
            );
        }

        if (booking.getStatus() != BookingStatus.COMPLETED) {
            return;
        }

                String method =
                booking.getPaymentMethod() == null
                        ? ""
                        : booking.getPaymentMethod().trim();

        boolean isSepay =
                "SEPAY".equalsIgnoreCase(method);

        boolean isCash =
                "CASH".equalsIgnoreCase(method)
                        || "COD".equalsIgnoreCase(method);

        boolean isPaid =
                booking.getPaymentStatus() == PaymentStatus.PAID;

        // SEPAY: phải đã thanh toán.
        // CASH: thợ thu tiền mặt trực tiếp, không cần PAID.
        if (!(isSepay && isPaid) && !isCash) {
            return;
        }

        if (repository
                .findByBookingId(booking.getBookingId())
                .isPresent()) {
            return;
        }

        LocalDateTime now = LocalDateTime.now();

        repository.save(
                BookingPayoutOutbox.builder()
                        .bookingId(booking.getBookingId())
                        .status("PENDING")
                        .retryCount(0)
                        .nextAttemptAt(now)
                        .createdAt(now)
                        .build()
        );
    }
}