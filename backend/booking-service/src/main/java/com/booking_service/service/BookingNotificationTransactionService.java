package com.booking_service.service;

import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.booking_service.entity.Booking;
import com.booking_service.repository.BookingRepository;

import lombok.RequiredArgsConstructor;


@Service
@RequiredArgsConstructor
public class BookingNotificationTransactionService {

    private final BookingRepository
            bookingRepository;

    private final BookingNotificationOutboxService
            outboxService;


    // =========================================================
    // CONFIRMED + REMINDER
    // =========================================================

    /**
     * Provider xác nhận booking.
     *
     * Cùng một local transaction:
     *
     * 1. Lưu Booking.
     * 2. Tạo BOOKING_CONFIRMED.
     * 3. Nếu là SCHEDULED thì tạo reminder.
     *
     * Nếu transaction rollback thì cả Booking và
     * Outbox cũng rollback cùng nhau.
     */
    @Transactional
    public Booking saveConfirmedWithEvent(
            Booking booking
    ) {

        Booking savedBooking =
                bookingRepository.save(
                        booking
                );


        outboxService.enqueueImmediate(
                savedBooking,
                "BOOKING_CONFIRMED"
        );


        outboxService.scheduleReminders(
                savedBooking
        );


        return savedBooking;
    }


    // =========================================================
    // SAVE + EVENT
    // =========================================================

    /**
     * Giữ tương thích toàn bộ code cũ.
     *
     * Dùng khi notification không cần metadata bổ sung.
     */
    @Transactional
    public Booking saveWithEvent(
            Booking booking,
            String eventType
    ) {

        return saveWithEventInternal(
                booking,
                eventType,
                null
        );
    }


    /**
     * Lưu Booking + tạo notification event
     * có metadata bổ sung.
     */
    @Transactional
    public Booking saveWithEvent(
            Booking booking,
            String eventType,
            Map<String, Object> extraData
    ) {

        return saveWithEventInternal(
                booking,
                eventType,
                extraData
        );
    }


    // =========================================================
    // SAVE + EVENT + CANCEL REMINDERS
    // =========================================================

    /**
     * Dùng khi booking bắt đầu bước vào quá trình thực hiện.
     *
     * Ví dụ:
     *
     * CONFIRMED -> ON_THE_WAY
     *
     * Lúc này reminder chưa gửi không còn cần thiết.
     */
    @Transactional
    public Booking saveWithEventAndCancelReminders(
            Booking booking,
            String eventType
    ) {

        return saveWithEventAndCancelRemindersInternal(
                booking,
                eventType,
                null
        );
    }


    /**
     * Giống method phía trên nhưng cho phép
     * truyền metadata vào notification.
     */
    @Transactional
    public Booking saveWithEventAndCancelReminders(
            Booking booking,
            String eventType,
            Map<String, Object> extraData
    ) {

        return saveWithEventAndCancelRemindersInternal(
                booking,
                eventType,
                extraData
        );
    }


    // =========================================================
    // TERMINAL STATUS
    // =========================================================

    /**
     * Dùng cho trạng thái kết thúc:
     *
     * REJECTED
     * CANCELLED
     * COMPLETED
     * BOOM
     */
    @Transactional
    public Booking saveTerminalWithEvent(
            Booking booking,
            String eventType
    ) {

        return saveTerminalWithEventInternal(
                booking,
                eventType,
                null
        );
    }


    /**
     * Terminal event có metadata.
     *
     * Ví dụ BOOKING_BOOM có thể chứa:
     *
     * noShowResult
     * validCallCount
     * missedCount
     * ...
     */
    @Transactional
    public Booking saveTerminalWithEvent(
            Booking booking,
            String eventType,
            Map<String, Object> extraData
    ) {

        return saveTerminalWithEventInternal(
                booking,
                eventType,
                extraData
        );
    }


    // =========================================================
    // INTERNAL - SAVE + EVENT
    // =========================================================

    private Booking saveWithEventInternal(
            Booking booking,
            String eventType,
            Map<String, Object> extraData
    ) {

        Booking savedBooking =
                bookingRepository.save(
                        booking
                );


        outboxService.enqueueImmediate(
                savedBooking,
                eventType,
                extraData
        );


        return savedBooking;
    }


    // =========================================================
    // INTERNAL - SAVE + EVENT + CANCEL REMINDERS
    // =========================================================

    private Booking saveWithEventAndCancelRemindersInternal(
            Booking booking,
            String eventType,
            Map<String, Object> extraData
    ) {

        Booking savedBooking =
                bookingRepository.save(
                        booking
                );


        outboxService.enqueueImmediate(
                savedBooking,
                eventType,
                extraData
        );


        outboxService.cancelPendingReminders(
                savedBooking.getBookingId()
        );


        return savedBooking;
    }


    // =========================================================
    // INTERNAL - TERMINAL
    // =========================================================

    private Booking saveTerminalWithEventInternal(
            Booking booking,
            String eventType,
            Map<String, Object> extraData
    ) {

        Booking savedBooking =
                bookingRepository.save(
                        booking
                );


        outboxService.enqueueImmediate(
                savedBooking,
                eventType,
                extraData
        );


        outboxService.cancelPendingReminders(
                savedBooking.getBookingId()
        );


        return savedBooking;
    }
}