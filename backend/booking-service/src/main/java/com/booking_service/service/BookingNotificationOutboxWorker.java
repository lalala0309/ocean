package com.booking_service.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;

import org.springframework.scheduling.annotation.Scheduled;

import org.springframework.stereotype.Service;

import com.booking_service.client.NotificationClient;

import com.booking_service.dto.notification.NotificationActionUpdateRequestDTO;
import com.booking_service.dto.notification.NotificationEventRequestDTO;

import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingNotificationOutbox;
import com.booking_service.entity.BookingStatus;
import com.booking_service.entity.BookingType;

import com.booking_service.repository.BookingRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;


@Slf4j
@Service
@RequiredArgsConstructor
public class BookingNotificationOutboxWorker {

    private static final String
            NOTIFICATION_ACTION_COMPLETED =
                    "NOTIFICATION_ACTION_COMPLETED";


    private final BookingOutboxClaimService
            claimService;

    private final BookingOutboxStateService
            stateService;

    private final NotificationClient
            notificationClient;

    private final BookingRepository
            bookingRepository;


    @Value(
            "${notification.internal-service-key}"
    )
    private String internalServiceKey;


    @Value(
            "${notification.outbox.batch-size:30}"
    )
    private int batchSize;


    @Value(
            "${notification.outbox.max-attempts:8}"
    )
    private int maxAttempts;


    @Value(
            "${notification.outbox.stale-seconds:120}"
    )
    private long staleSeconds;


    // =========================================================
    // POLLING
    // =========================================================

    @Scheduled(
            fixedDelayString =
                    "${notification.outbox.poll-delay-ms:2000}"
    )
    public void process() {

        recoverStaleEvents();


        List<BookingNotificationOutbox> events =
                claimService.claimBatch(
                        batchSize
                );


        for (
                BookingNotificationOutbox event
                : events
        ) {

            processOne(
                    event
            );
        }
    }


    // =========================================================
    // PROCESS ONE
    // =========================================================

    private void processOne(
            BookingNotificationOutbox event
    ) {

        // =====================================================
        // 1. CHECK REMINDER
        // =====================================================

        if (
                isReminder(
                        event
                )
                &&
                !isReminderStillValid(
                        event
                )
        ) {

            try {

                stateService.markCancelled(
                        event.getOutboxId(),
                        "Reminder không còn hợp lệ"
                );


            } catch (
                    Exception exception
            ) {

                log.error(
                        "Không thể CANCEL notification outbox"
                                + " | outboxId={}",
                        event.getOutboxId(),
                        exception
                );
            }


            return;
        }


        // =====================================================
        // 2. ACTION LIFECYCLE COMMAND
        // =====================================================
        //
        // Loại này KHÔNG tạo notification mới.
        //
        // Nó yêu cầu Notification Service cập nhật:
        //
        // PENDING -> COMPLETED
        // =====================================================

        if (
                NOTIFICATION_ACTION_COMPLETED
                        .equals(
                                event.getEventType()
                        )
        ) {

            processActionCompletion(
                    event
            );

            return;
        }


        // =====================================================
        // 3. NORMAL NOTIFICATION EVENT
        // =====================================================

        NotificationEventRequestDTO request =
                NotificationEventRequestDTO
                        .builder()

                        .eventId(
                                event.getEventId()
                        )

                        .sourceService(
                                "BOOKING_SERVICE"
                        )

                        .recipientUserId(
                                event.getRecipientUserId()
                        )

                        .eventType(
                                event.getEventType()
                        )

                        .referenceType(
                                "BOOKING"
                        )

                        .referenceId(
                                event.getBookingId()
                        )

                        .occurredAt(
                                event.getOccurredAt()
                        )

                        .data(
                                event.getPayload()
                        )

                        .build();


        // =====================================================
        // 4. SEND TO NOTIFICATION SERVICE
        // =====================================================

        try {

            notificationClient.sendEvent(
                    internalServiceKey,
                    request
            );


        } catch (
                Exception exception
        ) {

            try {

                stateService.markFailed(
                        event.getOutboxId(),
                        exception.getMessage(),
                        maxAttempts
                );


            } catch (
                    Exception stateException
            ) {

                log.error(
                        "Không thể cập nhật trạng thái FAILED"
                                + " | outboxId={}",
                        event.getOutboxId(),
                        stateException
                );
            }


            log.warn(
                    "Notification FAILED"
                            + " | outboxId={}"
                            + " | bookingId={}"
                            + " | type={}"
                            + " | error={}",

                    event.getOutboxId(),

                    event.getBookingId(),

                    event.getEventType(),

                    exception.getMessage()
            );


            return;
        }


        // =====================================================
        // 5. MARK NORMAL EVENT SENT
        // =====================================================
        //
        // Notification Service đã nhận thành công.
        //
        // Nếu mark SENT lỗi:
        //
        // event vẫn PROCESSING.
        //
        // stale recovery sẽ retry cùng eventId.
        //
        // Notification Service có idempotency nên
        // không tạo notification lần hai.
        // =====================================================

        try {

            stateService.markSent(
                    event.getOutboxId()
            );


            log.info(
                    "Notification SENT"
                            + " | outboxId={}"
                            + " | bookingId={}"
                            + " | type={}",

                    event.getOutboxId(),

                    event.getBookingId(),

                    event.getEventType()
            );


        } catch (
                Exception exception
        ) {

            log.error(
                    "Notification đã gửi nhưng "
                            + "không thể mark SENT"
                            + " | outboxId={}"
                            + " | eventId={}",

                    event.getOutboxId(),

                    event.getEventId(),

                    exception
            );
        }
    }


    // =========================================================
    // PROCESS ACTION COMPLETION
    // =========================================================

    private void processActionCompletion(
            BookingNotificationOutbox event
    ) {

        Map<String, Object> payload =
                event.getPayload();


        String notificationType =
                getPayloadString(
                        payload,
                        "notificationType"
                );


        String actionType =
                getPayloadString(
                        payload,
                        "actionType"
                );


        // =====================================================
        // VALIDATE PAYLOAD
        // =====================================================

        if (
                notificationType == null
                ||
                actionType == null
        ) {

            try {

                stateService.markFailed(
                        event.getOutboxId(),
                        "Action outbox thiếu notificationType hoặc actionType",
                        maxAttempts
                );


            } catch (
                    Exception stateException
            ) {

                log.error(
                        "Không thể mark FAILED action outbox"
                                + " | outboxId={}",
                        event.getOutboxId(),
                        stateException
                );
            }


            log.warn(
                    "Action outbox payload không hợp lệ"
                            + " | outboxId={}"
                            + " | bookingId={}",

                    event.getOutboxId(),

                    event.getBookingId()
            );


            return;
        }


        // =====================================================
        // BUILD REQUEST
        // =====================================================

        NotificationActionUpdateRequestDTO request =
                NotificationActionUpdateRequestDTO
                        .builder()

                        .recipientUserId(
                                event.getRecipientUserId()
                        )

                        .notificationType(
                                notificationType
                        )

                        .referenceType(
                                "BOOKING"
                        )

                        .referenceId(
                                event.getBookingId()
                        )

                        .actionType(
                                actionType
                        )

                        .build();


        // =====================================================
        // SEND ACTION COMMAND
        // =====================================================

        try {

            notificationClient
                    .completeAction(
                            internalServiceKey,
                            request
                    );


        } catch (
                Exception exception
        ) {

            try {

                /*
                 * Có thể Notification event gốc
                 * chưa được worker xử lý xong.
                 *
                 * Khi đó Notification Service trả 404.
                 *
                 * markFailed() sẽ đưa event vào cơ chế retry.
                 */
                stateService.markFailed(
                        event.getOutboxId(),
                        exception.getMessage(),
                        maxAttempts
                );


            } catch (
                    Exception stateException
            ) {

                log.error(
                        "Không thể cập nhật FAILED action outbox"
                                + " | outboxId={}",
                        event.getOutboxId(),
                        stateException
                );
            }


            log.warn(
                    "Notification action update FAILED"
                            + " | outboxId={}"
                            + " | bookingId={}"
                            + " | notificationType={}"
                            + " | actionType={}"
                            + " | error={}",

                    event.getOutboxId(),

                    event.getBookingId(),

                    notificationType,

                    actionType,

                    exception.getMessage()
            );


            return;
        }


        // =====================================================
        // MARK ACTION OUTBOX SENT
        // =====================================================

        try {

            stateService.markSent(
                    event.getOutboxId()
            );


            log.info(
                    "Notification action COMPLETED sent"
                            + " | outboxId={}"
                            + " | bookingId={}"
                            + " | notificationType={}"
                            + " | actionType={}",

                    event.getOutboxId(),

                    event.getBookingId(),

                    notificationType,

                    actionType
            );


        } catch (
                Exception exception
        ) {

            /*
             * Notification Service đã update thành công
             * nhưng Booking Service chưa mark SENT được.
             *
             * Event sẽ giữ PROCESSING.
             *
             * Sau stale recovery sẽ gửi lại command.
             *
             * Notification Service kiểm tra:
             *
             * actionStatus == COMPLETED
             *
             * => idempotent
             * => không realtime lần hai.
             */
            log.error(
                    "Action notification đã update nhưng "
                            + "không thể mark SENT"
                            + " | outboxId={}"
                            + " | eventId={}",

                    event.getOutboxId(),

                    event.getEventId(),

                    exception
            );
        }
    }


    // =========================================================
    // PAYLOAD HELPER
    // =========================================================

    private String getPayloadString(
            Map<String, Object> payload,
            String key
    ) {

        if (
                payload == null
                ||
                key == null
        ) {

            return null;
        }


        Object value =
                payload.get(
                        key
                );


        if (
                value == null
        ) {

            return null;
        }


        String text =
                value
                        .toString()
                        .trim();


        return text.isBlank()
                ? null
                : text;
    }


    // =========================================================
    // IS REMINDER
    // =========================================================


        private boolean isReminder(
                BookingNotificationOutbox event
        ) {
        if (event == null || event.getEventType() == null) {
                return false;
        }

        String eventType = event.getEventType();

        return "BOOKING_REMINDER_12H".equals(eventType)
                || "BOOKING_REMINDER_4H".equals(eventType)
                || "BOOKING_REMINDER_SOON".equals(eventType)
                || "PROVIDER_BOOKING_REMINDER_SOON".equals(eventType)
                || "PROVIDER_STAFF_REMINDER_SOON".equals(eventType)
                
                // Tương thích các bản ghi cũ chưa xử lý.
                || "BOOKING_REMINDER_TOMORROW".equals(eventType);
        }



    // =========================================================
    // VALIDATE REMINDER
    // =========================================================

    private boolean isReminderStillValid(
            BookingNotificationOutbox event
    ) {

        Booking booking =
                bookingRepository
                        .findById(
                                event.getBookingId()
                        )
                        .orElse(
                                null
                        );


        if (
                booking == null
        ) {

            return false;
        }


        /*
         * Chỉ Scheduled mới có reminder.
         */
        if (
                booking.getBookingType()
                != BookingType.SCHEDULED
        ) {

            return false;
        }


        /*
         * Reminder chỉ gửi khi booking
         * vẫn đang CONFIRMED.
         *
         * Không gửi nếu đã:
         *
         * ON_THE_WAY
         * ARRIVAL_CONFIRMING
         * ARRIVED
         * IN_PROGRESS
         * COMPLETION_CONFIRMING
         * COMPLETED
         * CANCELLED
         * REJECTED
         * BOOM
         */
        if (
                booking.getStatus()
                != BookingStatus.CONFIRMED
        ) {

            return false;
        }


        if (
                booking.getScheduledTime()
                == null
        ) {

            return false;
        }


        if (
                event.getPayload()
                == null
        ) {

            return false;
        }


        Object expectedScheduledTime =
                event.getPayload()
                        .get(
                                "scheduledTime"
                        );


        if (
                expectedScheduledTime
                == null
        ) {

            return false;
        }


        /*
         * Booking đã đổi lịch.
         *
         * Reminder cũ không được gửi.
         */
        if (
                !booking.getScheduledTime()
                        .toString()
                        .equals(
                                expectedScheduledTime
                                        .toString()
                        )
        ) {

            return false;
        }


        LocalDateTime now = LocalDateTime.now();

        // Không gửi khi lịch hẹn đã bắt đầu hoặc đã qua.
        if (!now.isBefore(booking.getScheduledTime())) {
                return false;
        }

        // Không gửi lời nhắc quá muộn.
        //
        // Cho phép Worker trễ tối đa 10 phút do:
        // - Service khởi động lại.
        // - Lỗi mạng tạm thời.
        // - Outbox retry.
        //
        // Quá 10 phút thì hủy lời nhắc cũ,
        // tránh thông báo "còn 24 giờ" khi chỉ
        // còn vài phút đến lịch hẹn.
        LocalDateTime reminderTime = event.getAvailableAt();

        if (reminderTime == null) {
                return false;
        }

        LocalDateTime latestAllowedTime =
                reminderTime.plusMinutes(10);

        return !now.isAfter(latestAllowedTime);
    }


    // =========================================================
    // RECOVER STALE
    // =========================================================

    private void recoverStaleEvents() {

        LocalDateTime cutoff =
                LocalDateTime.now()
                        .minusSeconds(
                                staleSeconds
                        );


        int recovered =
                claimService
                        .recoverStale(
                                cutoff
                        );


        if (
                recovered > 0
        ) {

            log.warn(
                    "Recovered {} stale outbox events",
                    recovered
            );
        }
    }
}