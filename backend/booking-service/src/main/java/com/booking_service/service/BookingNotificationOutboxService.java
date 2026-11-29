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

import com.booking_service.client.ProviderClient;
import com.booking_service.dto.ProviderProfileResponseDTO;
import com.booking_service.entity.PaymentStatus;
import com.booking_service.repository.BookingAssignmentRepository;
import com.booking_service.entity.BookingAssignment;
import com.booking_service.repository.BookingNotificationOutboxRepository;

import lombok.extern.slf4j.Slf4j;
import lombok.RequiredArgsConstructor;

@Slf4j
@Service
@RequiredArgsConstructor
public class BookingNotificationOutboxService {

    private static final String
            NOTIFICATION_ACTION_COMPLETED =
                    "NOTIFICATION_ACTION_COMPLETED";


    private final BookingNotificationOutboxRepository
            outboxRepository;

    private final ProviderClient providerClient;
    private final BookingAssignmentRepository bookingAssignmentRepository;

    private static final Map<String, String> PROVIDER_EVENT_MAP = Map.of(
            "BOOKING_CREATED", "PROVIDER_BOOKING_NEW",
            "BOOKING_CANCELLED", "PROVIDER_BOOKING_CANCELLED_BY_CUSTOMER",
            "BOOKING_BOOM", "PROVIDER_BOOKING_BOOM",
            "BOOKING_COMPLETED", "PROVIDER_BOOKING_COMPLETED"
    );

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
        enqueueProviderMirror(booking, eventType, data);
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

                Long ownerUserId =
                        resolveProviderOwnerUserId(booking.getProviderId());

                if (ownerUserId != null) {
                        createOutboxForRecipient(
                                booking,
                                ownerUserId,
                                "PROVIDER_BOOKING_REMINDER_SOON",
                                "PROVIDER:" + booking.getBookingId()
                                        + ":PROVIDER_BOOKING_REMINDER_SOON:"
                                        + booking.getScheduledTime(),
                                reminder1h,
                                data
                        );
                }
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

    // =========================================================
    // PROVIDER NOTIFICATIONS
    // =========================================================

    private void enqueueProviderMirror(
            Booking booking,
            String eventType,
            Map<String, Object> data
    ) {

        String providerEvent = PROVIDER_EVENT_MAP.get(eventType);

        if (providerEvent == null
                || booking == null
                || booking.getProviderId() == null) {
            return;
        }

        if ("BOOKING_CANCELLED".equals(eventType)) {

            // Provider tự hủy thì không báo lại cho chính provider.
            if (data != null
                    && "PROVIDER".equals(String.valueOf(data.get("cancelledBy")))) {
                return;
            }

            // Hệ thống tự hủy do hết hạn thanh toán, không phải khách hủy.
            if (booking.getPaymentStatus() == PaymentStatus.EXPIRED) {
                return;
            }
        }

        Long ownerUserId = resolveProviderOwnerUserId(booking.getProviderId());

        if (ownerUserId == null) {
            return;
        }

        createOutboxForRecipient(
                booking,
                ownerUserId,
                providerEvent,
                "PROVIDER:" + booking.getBookingId() + ":" + providerEvent,
                LocalDateTime.now(),
                data
        );

        if ("BOOKING_CANCELLED".equals(eventType)) {
            enqueueStaffCancelled(booking, data);
        } else if ("BOOKING_COMPLETED".equals(eventType)) {
            enqueueStaffEvent(booking, data, "PROVIDER_STAFF_BOOKING_COMPLETED");
        }
    }

    /**
     * Lấy userId của chủ provider. Lỗi gọi provider-service chỉ ghi log,
     * không được làm hỏng luồng đặt đơn.
     */
    private Long resolveProviderOwnerUserId(Long providerProfileId) {

        if (providerProfileId == null) {
            return null;
        }

        try {
            ProviderProfileResponseDTO provider =
                    providerClient.getProvider(providerProfileId);

            return provider == null ? null : provider.getUserId();

        } catch (Exception exception) {
            log.warn(
                    "Không lấy được userId provider | providerId={} | error={}",
                    providerProfileId,
                    exception.getMessage()
            );
            return null;
        }
    }


    /** Giống createOutboxIfAbsent nhưng chọn người nhận. */
    private void createOutboxForRecipient(
            Booking booking,
            Long recipientUserId,
            String eventType,
            String dedupKey,
            LocalDateTime availableAt,
            Map<String, Object> data
    ) {

        if (booking == null
                || booking.getBookingId() == null
                || recipientUserId == null
                || eventType == null || eventType.isBlank()
                || dedupKey == null || dedupKey.isBlank()
                || outboxRepository.existsByDedupKey(dedupKey)) {
            return;
        }

        LocalDateTime now = LocalDateTime.now();

        outboxRepository.save(
                BookingNotificationOutbox.builder()
                        .eventId(UUID.randomUUID().toString())
                        .dedupKey(dedupKey)
                        .bookingId(booking.getBookingId())
                        .recipientUserId(recipientUserId)
                        .eventType(eventType)
                        .occurredAt(now)
                        .availableAt(availableAt != null ? availableAt : now)
                        .payload(data != null
                                ? new HashMap<>(data)
                                : new HashMap<>())
                        .status(OutboxStatus.PENDING)
                        .attemptCount(0)
                        .build()
        );
    }

    /** Thông báo cho NHÂN VIÊN khi được giao đơn. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void enqueueStaffAssigned(Booking booking, Long staffUserId) {

        if (booking == null
                || booking.getBookingId() == null
                || staffUserId == null) {
            return;
        }

        createOutboxForRecipient(
                booking,
                staffUserId,
                "PROVIDER_STAFF_ASSIGNED",
                "PROVIDER:" + booking.getBookingId()
                        + ":PROVIDER_STAFF_ASSIGNED:" + staffUserId,
                LocalDateTime.now(),
                buildBasePayload(booking)
        );

        // Nhắc nhân viên trước giờ hẹn 1 giờ (chỉ đơn đặt lịch trước).
        if (booking.getBookingType() == BookingType.SCHEDULED
                && booking.getScheduledTime() != null) {

            LocalDateTime reminder1h =
                    booking.getScheduledTime().minusHours(1);

            if (!reminder1h.isBefore(LocalDateTime.now())) {

                Map<String, Object> reminderData = buildBasePayload(booking);
                reminderData.put(
                        "scheduledTime",
                        booking.getScheduledTime().toString());

                createOutboxForRecipient(
                        booking,
                        staffUserId,
                        "PROVIDER_STAFF_REMINDER_SOON",
                        "PROVIDER:" + booking.getBookingId()
                                + ":PROVIDER_STAFF_REMINDER_SOON:"
                                + staffUserId + ":"
                                + booking.getScheduledTime(),
                        reminder1h,
                        reminderData
                );
            }
        }
    }

    /** Báo cho NHÂN VIÊN đang được giao đơn khi đơn bị hủy. */
    private void enqueueStaffCancelled(
            Booking booking,
            Map<String, Object> data
    ) {
        try {
            for (BookingAssignment assignment :
                    bookingAssignmentRepository
                            .findByBooking_BookingId(booking.getBookingId())) {

                Long staffUserId = assignment.getStaffUserId();

                if (staffUserId == null) {
                    continue;
                }

                createOutboxForRecipient(
                        booking,
                        staffUserId,
                        "PROVIDER_STAFF_BOOKING_CANCELLED",
                        "PROVIDER:" + booking.getBookingId()
                                + ":PROVIDER_STAFF_BOOKING_CANCELLED:" + staffUserId,
                        LocalDateTime.now(),
                        data
                );
            }
        } catch (Exception exception) {
            log.warn(
                    "Không tạo được thông báo hủy cho nhân viên | bookingId={} | error={}",
                    booking.getBookingId(),
                    exception.getMessage()
            );
        }
    }

    /** Báo cho NHÂN VIÊN đang được giao đơn (dùng cho boom, hoàn thành). */
    private void enqueueStaffEvent(
            Booking booking,
            Map<String, Object> data,
            String staffEventType
    ) {
        try {
            for (BookingAssignment assignment :
                    bookingAssignmentRepository
                            .findByBooking_BookingId(booking.getBookingId())) {

                Long staffUserId = assignment.getStaffUserId();

                if (staffUserId == null) {
                    continue;
                }

                createOutboxForRecipient(
                        booking,
                        staffUserId,
                        staffEventType,
                        "PROVIDER:" + booking.getBookingId()
                                + ":" + staffEventType + ":" + staffUserId,
                        LocalDateTime.now(),
                        data
                );
            }
        } catch (Exception exception) {
            log.warn(
                    "Không tạo được thông báo cho nhân viên | bookingId={} | eventType={} | error={}",
                    booking.getBookingId(),
                    staffEventType,
                    exception.getMessage()
            );
        }
    }

    /** Khách xác nhận đã gặp người thực hiện: báo provider và nhân viên. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void enqueueArrivalConfirmed(Booking booking) {

        if (booking == null || booking.getBookingId() == null) {
            return;
        }

        Map<String, Object> data = buildBasePayload(booking);

        Long ownerUserId =
                resolveProviderOwnerUserId(booking.getProviderId());

        if (ownerUserId != null) {
            createOutboxForRecipient(
                    booking,
                    ownerUserId,
                    "PROVIDER_ARRIVAL_CONFIRMED",
                    "PROVIDER:" + booking.getBookingId()
                            + ":PROVIDER_ARRIVAL_CONFIRMED:" + ownerUserId,
                    LocalDateTime.now(),
                    data
            );
        }

        try {
            for (BookingAssignment assignment :
                    bookingAssignmentRepository
                            .findByBooking_BookingId(booking.getBookingId())) {

                Long staffUserId = assignment.getStaffUserId();

                if (staffUserId == null
                        || staffUserId.equals(ownerUserId)) {
                    continue;
                }

                createOutboxForRecipient(
                        booking,
                        staffUserId,
                        "PROVIDER_ARRIVAL_CONFIRMED",
                        "PROVIDER:" + booking.getBookingId()
                                + ":PROVIDER_ARRIVAL_CONFIRMED:" + staffUserId,
                        LocalDateTime.now(),
                        data
                );
            }
        } catch (Exception exception) {
            log.warn(
                    "Không tạo được thông báo xác nhận đến nơi cho nhân viên"
                            + " | bookingId={} | error={}",
                    booking.getBookingId(),
                    exception.getMessage()
            );
        }
    }

    /** Khách đánh giá đơn: báo provider và nhân viên thực hiện. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void enqueueReviewCreated(
            Booking booking,
            Long reviewId,
            Integer rating
    ) {

        if (booking == null
                || booking.getBookingId() == null
                || reviewId == null) {
            return;
        }

        Map<String, Object> data = buildBasePayload(booking);
        data.put("reviewId", reviewId);
        data.put("rating", rating);

        Long ownerUserId =
                resolveProviderOwnerUserId(booking.getProviderId());

        if (ownerUserId != null) {
            createOutboxForRecipient(
                    booking,
                    ownerUserId,
                    "PROVIDER_REVIEW_NEW",
                    "PROVIDER:" + booking.getBookingId()
                            + ":PROVIDER_REVIEW_NEW:" + reviewId,
                    LocalDateTime.now(),
                    data
            );
        }

        try {
            for (BookingAssignment assignment :
                    bookingAssignmentRepository
                            .findByBooking_BookingId(booking.getBookingId())) {

                Long staffUserId = assignment.getStaffUserId();

                if (staffUserId == null
                        || staffUserId.equals(ownerUserId)) {
                    continue;
                }

                createOutboxForRecipient(
                        booking,
                        staffUserId,
                        "PROVIDER_STAFF_REVIEW_NEW",
                        "PROVIDER:" + booking.getBookingId()
                                + ":PROVIDER_STAFF_REVIEW_NEW:" + reviewId
                                + ":" + staffUserId,
                        LocalDateTime.now(),
                        data
                );
            }
        } catch (Exception exception) {
            log.warn(
                    "Không tạo được thông báo đánh giá cho nhân viên | bookingId={} | error={}",
                    booking.getBookingId(),
                    exception.getMessage()
            );
        }
    }
}