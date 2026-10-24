package com.booking_service.service;

import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.booking_service.entity.BookingNotificationOutbox;
import com.booking_service.entity.OutboxStatus;
import com.booking_service.repository.BookingNotificationOutboxRepository;

import lombok.RequiredArgsConstructor;


@Service
@RequiredArgsConstructor
public class BookingOutboxStateService {

    private final BookingNotificationOutboxRepository
            outboxRepository;


    // =========================================================
    // SENT
    // =========================================================

    @Transactional
    public void markSent(
            Long outboxId
    ) {

        BookingNotificationOutbox event =
                getEvent(
                        outboxId
                );


        event.setStatus(
                OutboxStatus.SENT
        );

        event.setProcessedAt(
                LocalDateTime.now()
        );

        event.setLockedAt(
                null
        );

        event.setNextRetryAt(
                null
        );

        event.setLastError(
                null
        );
    }


    // =========================================================
    // CANCELLED
    // =========================================================

    @Transactional
    public void markCancelled(
            Long outboxId,
            String reason
    ) {

        BookingNotificationOutbox event =
                getEvent(
                        outboxId
                );


        event.setStatus(
                OutboxStatus.CANCELLED
        );

        event.setProcessedAt(
                LocalDateTime.now()
        );

        event.setLockedAt(
                null
        );

        event.setNextRetryAt(
                null
        );

        event.setLastError(
                truncate(
                        reason
                )
        );
    }


    // =========================================================
    // FAILED / RETRY
    // =========================================================

    @Transactional
    public void markFailed(
            Long outboxId,
            String error,
            int maxAttempts
    ) {

        BookingNotificationOutbox event =
                getEvent(
                        outboxId
                );


        int currentAttemptCount =
                event.getAttemptCount() != null
                        ? event.getAttemptCount()
                        : 0;


        int attempts =
                currentAttemptCount + 1;


        event.setAttemptCount(
                attempts
        );

        event.setLockedAt(
                null
        );

        event.setLastError(
                truncate(
                        error
                )
        );


        if (
                attempts
                >= maxAttempts
        ) {

            event.setStatus(
                    OutboxStatus.DEAD
            );

            event.setProcessedAt(
                    LocalDateTime.now()
            );

            event.setNextRetryAt(
                    null
            );

            return;
        }


        event.setStatus(
                OutboxStatus.PENDING
        );


        event.setProcessedAt(
                null
        );


        event.setNextRetryAt(
                LocalDateTime.now()
                        .plusSeconds(
                                retryDelaySeconds(
                                        attempts
                                )
                        )
        );
    }


    // =========================================================
    // GET EVENT
    // =========================================================

    private BookingNotificationOutbox getEvent(
            Long outboxId
    ) {

        if (outboxId == null) {

            throw new IllegalArgumentException(
                    "outboxId không được để trống"
            );
        }


        return outboxRepository
                .findById(
                        outboxId
                )
                .orElseThrow(
                        () ->
                                new IllegalStateException(
                                        "Không tìm thấy outbox: "
                                                + outboxId
                                )
                );
    }


    // =========================================================
    // RETRY DELAY
    // =========================================================

    private long retryDelaySeconds(
            int attempt
    ) {

        /*
         * attempt 1 -> 5 giây
         * attempt 2 -> 10 giây
         * attempt 3 -> 20 giây
         * attempt 4 -> 40 giây
         * attempt 5 -> 80 giây
         * attempt 6 -> 160 giây
         * tối đa -> 300 giây
         */

        int exponent =
                Math.min(
                        Math.max(
                                attempt - 1,
                                0
                        ),
                        6
                );


        long delay =
                5L
                * (
                    1L << exponent
                );


        return Math.min(
                delay,
                300L
        );
    }


    // =========================================================
    // ERROR MESSAGE
    // =========================================================

    private String truncate(
            String value
    ) {

        if (value == null) {
            return null;
        }


        if (
                value.length()
                <= 1000
        ) {
            return value;
        }


        return value.substring(
                0,
                1000
        );
    }
}