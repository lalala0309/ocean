package com.booking_service.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import org.springframework.data.repository.query.Param;

import com.booking_service.entity.BookingNotificationOutbox;


public interface BookingNotificationOutboxRepository
        extends JpaRepository<
                BookingNotificationOutbox,
                Long
        > {

    boolean existsByDedupKey(
            String dedupKey
    );


    @Query(
            value = """
                    SELECT *
                    FROM booking_notification_outbox
                    WHERE status = 'PENDING'
                      AND available_at <= NOW(6)
                      AND (
                            next_retry_at IS NULL
                            OR next_retry_at <= NOW(6)
                      )
                    ORDER BY available_at ASC,
                             created_at ASC
                    LIMIT :batchSize
                    FOR UPDATE SKIP LOCKED
                    """,
            nativeQuery = true
    )
    List<BookingNotificationOutbox>
    lockNextBatch(
            @Param("batchSize")
            int batchSize
    );


    @Modifying
    @Query(
            value = """
                    UPDATE booking_notification_outbox
                    SET status = 'PENDING',
                        locked_at = NULL
                    WHERE status = 'PROCESSING'
                      AND locked_at IS NOT NULL
                      AND locked_at < :cutoff
                    """,
            nativeQuery = true
    )
    int recoverStaleProcessing(
            @Param("cutoff")
            LocalDateTime cutoff
    );



        @Modifying
        @Query(
                value = """
                        UPDATE booking_notification_outbox
                        SET status = 'CANCELLED',
                        processed_at = NOW(6),
                        locked_at = NULL,
                        next_retry_at = NULL
                        WHERE booking_id = :bookingId
                        AND status = 'PENDING'
                        AND event_type IN (
                        'BOOKING_REMINDER_12H',
                        'BOOKING_REMINDER_4H',
                        'BOOKING_REMINDER_SOON',
                        'BOOKING_REMINDER_TOMORROW'
                        )
                        """,
                nativeQuery = true
        )
        int cancelPendingReminders(
                @Param("bookingId") Long bookingId
        );

}