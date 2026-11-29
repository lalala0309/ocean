package com.booking_service.service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;

import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingNotificationOutbox;
import com.booking_service.entity.BookingType;
import com.booking_service.entity.OutboxStatus;

import com.booking_service.repository.BookingNotificationOutboxRepository;

import lombok.RequiredArgsConstructor;


@Service
@RequiredArgsConstructor
public class BookingNotificationOutboxService {

    private static final String
            NOTIFICATION_ACTION_COMPLETED =
                    "NOTIFICATION_ACTION_COMPLETED";


    private final BookingNotificationOutboxRepository
            outboxRepository;


    // =========================================================
    // EVENT GỬI NGAY
    // =========================================================

    /**
     * Giữ tương thích với toàn bộ code cũ.
     *
     * Dùng khi event không cần metadata bổ sung.
     */
    @Transactional(
            propagation = Propagation.MANDATORY
    )
    public void enqueueImmediate(
            Booking booking,
            String eventType
    ) {

        enqueueImmediate(
                booking,
                eventType,
                null
        );
    }


    /**
     * Event gửi ngay có metadata bổ sung.
     *
     * Ví dụ:
     *
     * BOOKING_ARRIVAL_CONFIRMING:
     * - distanceMeters
     * - accuracyMeters
     * - moverUserId
     *
     * BOOKING_STAFF_NEARBY:
     * - distanceMeters
     * - accuracyMeters
     *
     * BOOKING_BOOM:
     * - noShowResult
     * - validCallCount
     */
    @Transactional(
            propagation = Propagation.MANDATORY
    )
    public void enqueueImmediate(
            Booking booking,
            String eventType,
            Map<String, Object> extraData
    ) {

        Map<String, Object> data =
                buildBasePayload(
                        booking
                );


        mergeExtraData(
                data,
                extraData
        );


        createOutboxIfAbsent(

                booking,

                eventType,

                buildStatusDedupKey(
                        booking != null
                                ? booking.getBookingId()
                                : null,

                        eventType
                ),

                LocalDateTime.now(),

                data
        );
    }


    // =========================================================
    // NOTIFICATION ACTION COMPLETED
    // =========================================================

    /**
     * Ghi command cập nhật action notification
     * vào Booking Outbox.
     *
     * Command này không tạo notification mới.
     *
     * Worker sẽ gửi yêu cầu sang Notification Service:
     *
     * PENDING -> COMPLETED
     *
     * Ví dụ:
     *
     * BOOKING_ARRIVAL_CONFIRMING
     * + CONFIRM_ARRIVAL
     *
     * BOOKING_COMPLETION_CONFIRMING
     * + CONFIRM_COMPLETION
     *
     * Propagation.MANDATORY đảm bảo command này
     * phải nằm trong transaction nghiệp vụ hiện tại.
     */
    @Transactional(
            propagation = Propagation.MANDATORY
    )
    public void enqueueActionCompleted(
            Booking booking,
            String notificationType,
            String actionType
    ) {

        if (
                booking == null
                ||
                booking.getBookingId() == null
                ||
                booking.getCustomerId() == null
                ||
                notificationType == null
                ||
                notificationType.isBlank()
                ||
                actionType == null
                ||
                actionType.isBlank()
        ) {

            return;
        }


        Map<String, Object> data =
                buildBasePayload(
                        booking
                );


        data.put(
                "notificationType",
                notificationType
        );


        data.put(
                "actionType",
                actionType
        );


        createOutboxIfAbsent(

                booking,

                NOTIFICATION_ACTION_COMPLETED,

                buildActionCompletedDedupKey(
                        booking.getBookingId(),
                        notificationType,
                        actionType
                ),

                LocalDateTime.now(),

                data
        );
    }



        @Transactional(propagation = Propagation.MANDATORY)
        public void scheduleReminders(Booking booking) {

        // Chỉ tạo lời nhắc cho đơn đặt lịch trước.
        if (booking == null
                || booking.getBookingType() != BookingType.SCHEDULED
                || booking.getScheduledTime() == null) {
                return;
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime scheduledTime = booking.getScheduledTime();

        Map<String, Object> data = buildBasePayload(booking);
        data.put("scheduledTime", scheduledTime.toString());

        // ================================================
        // 1. NHẮC TRƯỚC 12 GIỜ
        // ================================================
        LocalDateTime reminder12h = scheduledTime.minusHours(12);

        if (!reminder12h.isBefore(now)) {
                createOutboxIfAbsent(
                        booking,
                        "BOOKING_REMINDER_12H",
                        buildReminderDedupKey(
                                booking,
                                "BOOKING_REMINDER_12H"
                        ),
                        reminder12h,
                        data
                );
        }

        // ================================================
        // 2. NHẮC TRƯỚC 4 GIỜ
        // ================================================
        LocalDateTime reminder4h = scheduledTime.minusHours(4);

        if (!reminder4h.isBefore(now)) {
                createOutboxIfAbsent(
                        booking,
                        "BOOKING_REMINDER_4H",
                        buildReminderDedupKey(
                                booking,
                                "BOOKING_REMINDER_4H"
                        ),
                        reminder4h,
                        data
                );
        }

        // ================================================
        // 3. NHẮC TRƯỚC 1 GIỜ
        // Giữ eventType cũ để tương thích.
        // ================================================
        LocalDateTime reminder1h = scheduledTime.minusHours(1);

        if (!reminder1h.isBefore(now)) {
                createOutboxIfAbsent(
                        booking,
                        "BOOKING_REMINDER_SOON",
                        buildReminderDedupKey(
                                booking,
                                "BOOKING_REMINDER_SOON"
                        ),
                        reminder1h,
                        data
                );
        }
        }


    // =========================================================
    // HỦY REMINDER
    // =========================================================

    @Transactional(
            propagation = Propagation.MANDATORY
    )
    public void cancelPendingReminders(
            Long bookingId
    ) {

        if (
                bookingId == null
        ) {

            return;
        }


        outboxRepository
                .cancelPendingReminders(
                        bookingId
                );
    }


    // =========================================================
    // TẠO OUTBOX
    // =========================================================

    private void createOutboxIfAbsent(
            Booking booking,
            String eventType,
            String dedupKey,
            LocalDateTime availableAt,
            Map<String, Object> data
    ) {

        if (
                booking == null
                ||
                booking.getBookingId() == null
                ||
                booking.getCustomerId() == null
                ||
                eventType == null
                ||
                eventType.isBlank()
                ||
                dedupKey == null
                ||
                dedupKey.isBlank()
        ) {

            return;
        }


        /*
         * Tránh tạo lại cùng business event.
         *
         * Database còn có UNIQUE(dedup_key),
         * nên đây là thêm một lớp idempotency.
         */
        if (
                outboxRepository
                        .existsByDedupKey(
                                dedupKey
                        )
        ) {

            return;
        }


        LocalDateTime now =
                LocalDateTime.now();


        BookingNotificationOutbox event =
                BookingNotificationOutbox
                        .builder()

                        .eventId(
                                UUID.randomUUID()
                                        .toString()
                        )

                        .dedupKey(
                                dedupKey
                        )

                        .bookingId(
                                booking.getBookingId()
                        )

                        .recipientUserId(
                                booking.getCustomerId()
                        )

                        .eventType(
                                eventType
                        )

                        .occurredAt(
                                now
                        )

                        .availableAt(
                                availableAt != null
                                        ? availableAt
                                        : now
                        )

                        .payload(
                                data != null

                                        ? new HashMap<>(
                                                data
                                        )

                                        : new HashMap<>()
                        )

                        .status(
                                OutboxStatus.PENDING
                        )

                        .attemptCount(
                                0
                        )

                        .build();


        outboxRepository.save(
                event
        );
    }


    // =========================================================
    // BASE PAYLOAD
    // =========================================================

    private Map<String, Object> buildBasePayload(Booking booking) {

        Map<String, Object> data =
                new HashMap<>();


        if (
                booking == null
        ) {

            return data;
        }


        if (
                booking.getBookingId()
                != null
        ) {

            data.put(
                    "bookingId",
                    booking.getBookingId()
            );
        }


        if (
                booking.getServiceName()
                != null
        ) {

            data.put(
                    "serviceName",
                    booking.getServiceName()
            );
        }


        if (
                booking.getPackageName()
                != null
        ) {

            data.put(
                    "packageName",
                    booking.getPackageName()
            );
        }


        if (
                booking.getBookingType()
                != null
        ) {

            data.put(
                    "bookingType",
                    booking.getBookingType()
                            .name()
            );
        }

        if (booking.getCancellationReason() != null) {
                data.put(
                        "cancellationReason",
                        String.valueOf(booking.getCancellationReason())
                );
        }

        if (booking.getCancellationReason() != null
                && !booking.getCancellationReason().isBlank()) {

        data.put(
                "cancellationReason",
                booking.getCancellationReason()
        );
        }

        return data;
    }


    // =========================================================
    // EXTRA PAYLOAD
    // =========================================================

    private void mergeExtraData(
            Map<String, Object> target,
            Map<String, Object> extraData
    ) {

        if (
                target == null
                ||
                extraData == null
                ||
                extraData.isEmpty()
        ) {

            return;
        }


        extraData.forEach(
                (key, value) -> {

                    if (
                            key == null
                            ||
                            key.isBlank()
                            ||
                            "bookingId".equals(
                                    key
                            )
                    ) {

                        return;
                    }


                    target.put(
                            key,
                            value
                    );
                }
        );
    }


    // =========================================================
    // DEDUP KEY BUSINESS EVENT
    // =========================================================

    private String buildStatusDedupKey(
            Long bookingId,
            String eventType
    ) {

        if (
                bookingId == null
                ||
                eventType == null
                ||
                eventType.isBlank()
        ) {

            return null;
        }


        return "BOOKING:"
                + bookingId
                + ":"
                + eventType;
    }


    // =========================================================
    // DEDUP KEY ACTION COMPLETED
    // =========================================================

    private String buildActionCompletedDedupKey(
            Long bookingId,
            String notificationType,
            String actionType
    ) {

        if (
                bookingId == null
                ||
                notificationType == null
                ||
                notificationType.isBlank()
                ||
                actionType == null
                ||
                actionType.isBlank()
        ) {

            return null;
        }


        return "BOOKING:"
                + bookingId
                + ":ACTION_COMPLETED:"
                + notificationType
                + ":"
                + actionType;
    }


    // =========================================================
    // DEDUP KEY REMINDER
    // =========================================================

    private String buildReminderDedupKey(
            Booking booking,
            String eventType
    ) {

        if (
                booking == null
                ||
                booking.getBookingId()
                        == null
                ||
                booking.getScheduledTime()
                        == null
                ||
                eventType == null
                ||
                eventType.isBlank()
        ) {

            return null;
        }


        return "BOOKING:"
                + booking.getBookingId()
                + ":"
                + eventType
                + ":"
                + booking.getScheduledTime();
    }
}