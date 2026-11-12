package com.booking_service.service;

import com.booking_service.client.PaymentServiceClient;
import com.booking_service.entity.BookingRefundOutbox;
import com.booking_service.repository.BookingRefundOutboxRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class BookingRefundOutboxWorker {

    private final BookingRefundOutboxRepository repository;
    private final PaymentServiceClient paymentServiceClient;
    private final TransactionTemplate transactionTemplate;

    @Value("${internal.payment-service-key}")
    private String paymentInternalServiceKey;

    @Value("${booking.refund-outbox.enabled:false}")
    private boolean enabled;

    @Value("${booking.refund-outbox.batch-size:20}")
    private int batchSize;

    private record Claimed(
            Long id,
            Long bookingId,
            String reason
    ) {}

    @Scheduled(
        fixedDelayString =
            "${booking.refund-outbox.poll-ms:5000}"
    )
    public void process() {

        if (!enabled) {
            return;
        }

        List<Long> ids = repository.findDueIds(
                LocalDateTime.now(),
                PageRequest.of(0, Math.max(1, batchSize))
        );

        for (Long id : ids) {

            Claimed claimed = claim(id);

            if (claimed == null) {
                continue;
            }

            try {

                paymentServiceClient.createRefundForBooking(
                        claimed.bookingId(),
                        claimed.reason(),
                        paymentInternalServiceKey
                );

                markSent(claimed.id());

            } catch (Exception ex) {

                log.error(
                        "Refund outbox failed: id={}, bookingId={}",
                        claimed.id(),
                        claimed.bookingId(),
                        ex
                );

                markRetry(claimed.id(), ex.getMessage());
            }
        }
    }

    private Claimed claim(Long id) {

        return transactionTemplate.execute(tx -> {

            BookingRefundOutbox outbox = repository
                    .findByIdForUpdate(id)
                    .orElse(null);

            if (outbox == null) {
                return null;
            }

            if (!"PENDING".equals(outbox.getStatus())
                    && !"PROCESSING".equals(outbox.getStatus())) {
                return null;
            }

            if (outbox.getNextAttemptAt()
                    .isAfter(LocalDateTime.now())) {
                return null;
            }

            outbox.setStatus("PROCESSING");

            // Lease 2 phút.
            // Nếu worker chết, bản ghi sẽ được nhận lại.
            outbox.setNextAttemptAt(
                    LocalDateTime.now().plusMinutes(2)
            );

            repository.save(outbox);

            return new Claimed(
                    outbox.getId(),
                    outbox.getBookingId(),
                    outbox.getReason()
            );
        });
    }

    private void markSent(Long id) {

        transactionTemplate.executeWithoutResult(tx -> {

            BookingRefundOutbox outbox = repository
                    .findByIdForUpdate(id)
                    .orElseThrow();

            if (!"PROCESSING".equals(outbox.getStatus())) {
                return;
            }

            outbox.setStatus("SENT");
            outbox.setSentAt(LocalDateTime.now());
            outbox.setLastError(null);

            repository.save(outbox);
        });
    }

    private void markRetry(Long id, String message) {

        transactionTemplate.executeWithoutResult(tx -> {

            BookingRefundOutbox outbox = repository
                    .findByIdForUpdate(id)
                    .orElseThrow();

            if (!"PROCESSING".equals(outbox.getStatus())) {
                return;
            }

            int retry = outbox.getRetryCount() + 1;

            // Backoff tăng dần, tối đa 5 phút.
            long delaySeconds = Math.min(
                    300,
                    5L * (1L << Math.min(retry, 6))
            );

            outbox.setStatus("PENDING");
            outbox.setRetryCount(retry);
            outbox.setNextAttemptAt(
                    LocalDateTime.now().plusSeconds(delaySeconds)
            );

            if (message != null) {
                outbox.setLastError(
                        message.substring(
                                0,
                                Math.min(1000, message.length())
                        )
                );
            }

            repository.save(outbox);
        });
    }
}