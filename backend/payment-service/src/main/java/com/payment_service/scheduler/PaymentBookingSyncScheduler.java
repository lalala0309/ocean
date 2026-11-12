
package com.payment_service.scheduler;

import com.payment_service.client.BookingClient;
import com.payment_service.dto.UpdateBookingPaymentStatusRequestDTO;
import com.payment_service.entity.Payment;
import com.payment_service.enums.PaymentMethod;
import com.payment_service.enums.PaymentStatus;
import com.payment_service.repository.PaymentRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class PaymentBookingSyncScheduler {

    private final PaymentRepository paymentRepository;

    private final BookingClient bookingClient;

    @Value("${payment.booking-sync.batch-size:100}")
    private int batchSize;

    // =====================================================
    // SYNC PAID / EXPIRED TO BOOKING SERVICE
    // =====================================================

    @Scheduled(
            fixedDelayString =
                    "${payment.booking-sync.delay-ms:5000}"
    )
    public void synchronizeBookingPayments() {

        long lastPaymentId = 0L;

        int processedCount = 0;
        int failedCount = 0;

        int safeBatchSize = Math.max(
                1,
                Math.min(batchSize, 500)
        );

        while (true) {

            List<Payment> payments =
                    paymentRepository
                            .findPendingBookingSyncAfterId(
                                    PaymentMethod.SEPAY,
                                    List.of(
                                            PaymentStatus.PAID,
                                            PaymentStatus.EXPIRED
                                    ),
                                    lastPaymentId,
                                    PageRequest.of(
                                            0,
                                            safeBatchSize
                                    )
                            );

            if (payments.isEmpty()) {
                break;
            }

            for (Payment payment : payments) {

                lastPaymentId = payment.getPaymentId();

                try {

                    synchronizeOnePayment(payment);

                    processedCount++;

                } catch (Exception exception) {

                    failedCount++;

                    log.error(
                            "Booking payment sync failed: "
                                    + "paymentId={}, bookingId={}, status={}",
                            payment.getPaymentId(),
                            payment.getBookingId(),
                            payment.getStatus(),
                            exception
                    );
                }
            }

            if (payments.size() < safeBatchSize) {
                break;
            }
        }

        if (processedCount > 0 || failedCount > 0) {

            log.info(
                    "Booking payment sync finished: "
                            + "success={}, failed={}",
                    processedCount,
                    failedCount
            );
        }
    }

    // =====================================================
    // SYNCHRONIZE ONE PAYMENT
    // =====================================================

    private void synchronizeOnePayment(Payment payment) {

        Long bookingId = payment.getBookingId();

        PaymentStatus status = payment.getStatus();

        if (bookingId == null) {

            throw new IllegalStateException(
                    "Payment không có bookingId: "
                            + payment.getPaymentId()
            );
        }

        if (status != PaymentStatus.PAID
                && status != PaymentStatus.EXPIRED) {
            return;
        }

        // =================================================
        // SEND COMMITTED PAYMENT STATUS
        // =================================================

        bookingClient.updatePaymentStatus(
                bookingId,
                new UpdateBookingPaymentStatusRequestDTO(
                        status.name()
                )
        );

        // =================================================
        // MARK SUCCESS ONLY AFTER BOOKING ACKNOWLEDGES
        // =================================================

        int updated =
                paymentRepository.markBookingSyncCompleted(
                        payment.getPaymentId(),
                        status,
                        LocalDateTime.now()
                );

        if (updated != 1) {

            log.warn(
                    "Booking sync acknowledgement not saved: "
                            + "paymentId={}, status={}",
                    payment.getPaymentId(),
                    status
            );

            return;
        }

        log.info(
                "Booking payment synchronized: "
                        + "paymentId={}, bookingId={}, status={}",
                payment.getPaymentId(),
                bookingId,
                status
        );
    }
}
