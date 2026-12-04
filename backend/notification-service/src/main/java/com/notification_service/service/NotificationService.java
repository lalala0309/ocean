package com.notification_service.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

import org.springframework.context.ApplicationEventPublisher;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import org.springframework.http.HttpStatus;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.web.server.ResponseStatusException;

import com.notification_service.dto.event.NotificationActionUpdatedEventDTO;
import com.notification_service.dto.event.NotificationCreatedEventDTO;

import com.notification_service.dto.request.NotificationActionUpdateRequestDTO;
import com.notification_service.dto.request.NotificationEventRequestDTO;

import com.notification_service.dto.response.CustomerNotificationDTO;
import com.notification_service.dto.response.NotificationListResponseDTO;
import com.notification_service.dto.response.NotificationReadAllResponseDTO;
import com.notification_service.dto.response.NotificationResponseDTO;
import com.notification_service.dto.response.NotificationUnreadCountDTO;

import com.notification_service.entity.Notification;

import com.notification_service.repository.NotificationRepository;

import lombok.RequiredArgsConstructor;


@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository
            notificationRepository;

    private final NotificationTemplateService
            notificationTemplateService;


    /*
     * Spring application event publisher.
     *
     * Event được publish khi transaction vẫn còn đang mở.
     *
     * NotificationRealtimePublisher sẽ chỉ xử lý event
     * SAU KHI transaction COMMIT thành công.
     */
    private final ApplicationEventPublisher
            applicationEventPublisher;


    // =========================================================
    // INTERNAL - RECEIVE EVENT
    // =========================================================

    @Transactional
    public NotificationResponseDTO receiveEvent(
            NotificationEventRequestDTO request
    ) {

        // =====================================================
        // 1. CHECK IDEMPOTENCY
        // =====================================================

        Optional<Notification> existingNotification =
                notificationRepository
                        .findByEventIdAndRecipientUserId(
                                request.getEventId(),
                                request.getRecipientUserId()
                        );


        // =====================================================
        // 2. DUPLICATE EVENT
        // =====================================================
        //
        // Không tạo notification thứ hai.
        //
        // QUAN TRỌNG:
        // Không publish NotificationCreatedEventDTO.
        //
        // Vì vậy duplicate:
        // - không push WebSocket lần 2;
        // - không tăng badge lần 2;
        // - không hiện toast lần 2.
        // =====================================================

        if (
                existingNotification.isPresent()
        ) {

            return NotificationResponseDTO
                    .fromEntity(
                            existingNotification.get(),
                            true
                    );
        }


        // =====================================================
        // 3. CREATE NOTIFICATION FROM TEMPLATE
        // =====================================================

        Notification notification =
                notificationTemplateService
                        .createNotification(
                                request
                        );


        // =====================================================
        // 4. SAVE DATABASE
        // =====================================================
        //
        // saveAndFlush:
        //
        // - INSERT được gửi xuống DB ngay;
        // - transaction CHƯA commit.
        //
        // Transaction chỉ commit sau khi
        // receiveEvent() hoàn tất thành công.
        // =====================================================

        Notification savedNotification =
                notificationRepository
                        .saveAndFlush(
                                notification
                        );


        NotificationResponseDTO response =
                NotificationResponseDTO
                        .fromEntity(
                                savedNotification,
                                false
                        );


        // =====================================================
        // 5. PUBLISH LOCAL EVENT
        // =====================================================
        //
        // NotificationRealtimePublisher sẽ xử lý
        // bằng AFTER_COMMIT.
        //
        // Nếu transaction rollback:
        // WebSocket không được push.
        // =====================================================

        applicationEventPublisher
                .publishEvent(
                        new NotificationCreatedEventDTO(

                                savedNotification
                                        .getRecipientUserId(),

                                response
                        )
                );


        return response;
    }


    // =========================================================
    // INTERNAL - COMPLETE NOTIFICATION ACTION
    // =========================================================

    @Transactional
    public NotificationResponseDTO completeAction(
            NotificationActionUpdateRequestDTO request
    ) {

        // =====================================================
        // 1. NORMALIZE
        // =====================================================

        String notificationType =
                request
                        .getNotificationType()
                        .trim()
                        .toUpperCase(
                                Locale.ROOT
                        );


        String referenceType =
                request
                        .getReferenceType()
                        .trim()
                        .toUpperCase(
                                Locale.ROOT
                        );


        String actionType =
                request
                        .getActionType()
                        .trim()
                        .toUpperCase(
                                Locale.ROOT
                        );


        // =====================================================
        // 2. FIND ACTION NOTIFICATION
        // =====================================================

        Notification notification =
                notificationRepository
                        .findTopByRecipientUserIdAndTypeAndReferenceTypeAndReferenceIdAndActionTypeOrderByCreatedAtDesc(

                                request.getRecipientUserId(),

                                notificationType,

                                referenceType,

                                request.getReferenceId(),

                                actionType
                        )

                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Không tìm thấy notification action cần cập nhật."
                                        )
                        );


        // =====================================================
        // 3. VALIDATE ACTION REQUIRED
        // =====================================================

        if (
                !Boolean.TRUE.equals(
                        notification
                                .getActionRequired()
                )
        ) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Notification này không yêu cầu hành động."
            );
        }


        // =====================================================
        // 4. IDEMPOTENCY
        // =====================================================
        //
        // Outbox Worker có thể gửi lại command khi:
        //
        // - request timeout;
        // - mark SENT thất bại;
        // - stale recovery;
        // - service restart.
        //
        // Nếu đã COMPLETED:
        // - không update lần nữa;
        // - không realtime lần nữa.
        // =====================================================

        if (
                "COMPLETED"
                        .equalsIgnoreCase(
                                notification
                                        .getActionStatus()
                        )
        ) {

            return NotificationResponseDTO
                    .fromEntity(
                            notification,
                            true
                    );
        }


        // =====================================================
        // 5. ACTION PHẢI ĐANG PENDING
        // =====================================================

        if (
                !"PENDING"
                        .equalsIgnoreCase(
                                notification
                                        .getActionStatus()
                        )
        ) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Action notification không còn ở trạng thái PENDING."
            );
        }


        // =====================================================
        // 6. UPDATE ACTION STATUS
        // =====================================================

        notification.setActionStatus(
                "COMPLETED"
        );


        Notification savedNotification =
                notificationRepository
                        .saveAndFlush(
                                notification
                        );


        NotificationResponseDTO response =
                NotificationResponseDTO
                        .fromEntity(
                                savedNotification,
                                false
                        );


        // =====================================================
        // 7. PUBLISH LOCAL EVENT
        // =====================================================
        //
        // Chưa push WebSocket trực tiếp.
        //
        // NotificationRealtimePublisher chỉ push
        // sau khi transaction COMMIT thành công.
        // =====================================================

        applicationEventPublisher
                .publishEvent(
                        new NotificationActionUpdatedEventDTO(

                                savedNotification
                                        .getRecipientUserId(),

                                response
                        )
                );


        return response;
    }


    // =========================================================
    // CUSTOMER - LỊCH SỬ THANH TOÁN CỦA MỘT BOOKING
    // =========================================================

    @Transactional(
            readOnly = true
    )
    public List<CustomerNotificationDTO> getBookingPaymentHistory(
            Long userId,
            Long bookingId
    ) {

        return notificationRepository
                .findPaymentHistoryByBooking(
                        userId,
                        bookingId,
                        PageRequest.of(0, 100)
                )
                .stream()
                .map(CustomerNotificationDTO::fromEntity)
                .toList();
    }


    // =========================================================
    // CUSTOMER - GET NOTIFICATION LIST
    // =========================================================

    @Transactional(
            readOnly = true
    )
    public NotificationListResponseDTO getNotifications(
            Long userId,
            String category,
            Boolean isRead,
            int page,
            int size
    ) {

        validatePagination(
                page,
                size
        );


        String normalizedCategory =
                normalizeCategory(
                        category
                );


        Pageable pageable =
                PageRequest.of(
                        page,
                        size
                );


        Page<Notification> notificationPage =
                notificationRepository
                        .findForUser(
                                userId,
                                normalizedCategory,
                                isRead,
                                pageable
                        );


        List<CustomerNotificationDTO> content =
                notificationPage
                        .getContent()
                        .stream()

                        .map(
                                CustomerNotificationDTO::fromEntity
                        )

                        .toList();


        return NotificationListResponseDTO
                .builder()

                .content(
                        content
                )

                .page(
                        notificationPage
                                .getNumber()
                )

                .size(
                        notificationPage
                                .getSize()
                )

                .totalElements(
                        notificationPage
                                .getTotalElements()
                )

                .totalPages(
                        notificationPage
                                .getTotalPages()
                )

                .first(
                        notificationPage
                                .isFirst()
                )

                .last(
                        notificationPage
                                .isLast()
                )

                .hasNext(
                        notificationPage
                                .hasNext()
                )

                .hasPrevious(
                        notificationPage
                                .hasPrevious()
                )

                .build();
    }


    // =========================================================
    // CUSTOMER - GET NOTIFICATION DETAIL
    // =========================================================

    @Transactional(
            readOnly = true
    )
    public CustomerNotificationDTO getNotificationDetail(
            Long userId,
            Long notificationId
    ) {

        Notification notification =
                getOwnedNotification(
                        userId,
                        notificationId
                );


        return CustomerNotificationDTO
                .fromEntity(
                        notification
                );
    }


    // =========================================================
    // CUSTOMER - UNREAD COUNT
    // =========================================================

    @Transactional(
            readOnly = true
    )
    public NotificationUnreadCountDTO getUnreadCount(
            Long userId
    ) {

        long unreadCount =
                notificationRepository
                        .countByRecipientUserIdAndIsReadFalse(
                                userId
                        );


        return NotificationUnreadCountDTO
                .builder()

                .unreadCount(
                        unreadCount
                )

                .build();
    }


    // =========================================================
    // CUSTOMER - MARK ONE AS READ
    // =========================================================

    @Transactional
    public CustomerNotificationDTO markAsRead(
            Long userId,
            Long notificationId
    ) {

        Notification notification =
                getOwnedNotification(
                        userId,
                        notificationId
                );


        /*
         * Idempotent:
         *
         * Nếu notification đã đọc rồi
         * thì không cập nhật readAt lần nữa.
         */
        if (
                !Boolean.TRUE.equals(
                        notification.getIsRead()
                )
        ) {

            notification.setIsRead(
                    true
            );


            notification.setReadAt(
                    LocalDateTime.now()
            );


            notification =
                    notificationRepository
                            .save(
                                    notification
                            );
        }


        return CustomerNotificationDTO
                .fromEntity(
                        notification
                );
    }


    // =========================================================
    // CUSTOMER - MARK ALL AS READ
    // =========================================================

    @Transactional
    public NotificationReadAllResponseDTO markAllAsRead(
            Long userId
    ) {

        int updatedCount =
                notificationRepository
                        .markAllAsRead(
                                userId,
                                LocalDateTime.now()
                        );


        return NotificationReadAllResponseDTO
                .builder()

                .updatedCount(
                        updatedCount
                )

                .unreadCount(
                        0L
                )

                .message(
                        "Đã đánh dấu tất cả thông báo là đã đọc."
                )

                .build();
    }


    // =========================================================
    // GET OWNED NOTIFICATION
    // =========================================================

    private Notification getOwnedNotification(
            Long userId,
            Long notificationId
    ) {

        return notificationRepository
                .findByNotificationIdAndRecipientUserId(
                        notificationId,
                        userId
                )

                .orElseThrow(
                        () ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Không tìm thấy thông báo."
                                )
                );
    }


    // =========================================================
    // NORMALIZE CATEGORY
    // =========================================================

    private String normalizeCategory(String category) {

        if (category == null || category.isBlank()) {
                return null;
        }

        String normalized = category
                .trim()
                .toUpperCase(Locale.ROOT);

        return switch (normalized) {

                case "BOOKING",
                "WALLET",
                "PAYMENT_REFUND",
                "COMPLAINT",
                "CHAT",
                "SYSTEM" -> normalized;

                default -> throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Category thông báo không hợp lệ."
                );
        };
        }


    // =========================================================
    // VALIDATE PAGINATION
    // =========================================================

    private void validatePagination(
            int page,
            int size
    ) {

        if (
                page < 0
        ) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Page không được nhỏ hơn 0."
            );
        }


        if (
                size < 1
                ||
                size > 100
        ) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Size phải nằm trong khoảng từ 1 đến 100."
            );
        }
    }
}