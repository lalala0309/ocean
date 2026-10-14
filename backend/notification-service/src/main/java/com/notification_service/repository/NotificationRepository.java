package com.notification_service.repository;

import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import org.springframework.data.repository.query.Param;

import com.notification_service.entity.Notification;


public interface NotificationRepository
        extends JpaRepository<Notification, Long> {


    // =========================================================
    // IDEMPOTENCY
    // =========================================================

    /*
     * Kiểm tra event đã được tạo cho
     * Customer này chưa.
     */
    Optional<Notification>
    findByEventIdAndRecipientUserId(
            String eventId,
            Long recipientUserId
    );


    /*
     * Có thể dùng nhanh thay vì SELECT object.
     */
    boolean existsByEventIdAndRecipientUserId(
            String eventId,
            Long recipientUserId
    );


    // =========================================================
    // CUSTOMER NOTIFICATION LIST
    // =========================================================

    @Query("""
        SELECT n
        FROM Notification n
        WHERE n.recipientUserId = :userId
          AND (
                :category IS NULL
                OR n.category = :category
          )
          AND (
                :isRead IS NULL
                OR n.isRead = :isRead
          )
        ORDER BY n.createdAt DESC
    """)
    Page<Notification> findForUser(

            @Param("userId")
            Long userId,

            @Param("category")
            String category,

            @Param("isRead")
            Boolean isRead,

            Pageable pageable
    );


    // =========================================================
    // OWNERSHIP
    // =========================================================

    /*
     * Customer chỉ lấy được notification
     * thuộc tài khoản của chính mình.
     */
    Optional<Notification>
    findByNotificationIdAndRecipientUserId(
            Long notificationId,
            Long recipientUserId
    );


    // =========================================================
    // UNREAD COUNT
    // =========================================================

    long countByRecipientUserIdAndIsReadFalse(
            Long recipientUserId
    );


    // =========================================================
    // MARK ALL READ
    // =========================================================

    @Modifying
    @Query("""
        UPDATE Notification n
        SET n.isRead = true,
            n.readAt = :readAt
        WHERE n.recipientUserId = :userId
          AND n.isRead = false
    """)
    int markAllAsRead(

            @Param("userId")
            Long userId,

            @Param("readAt")
            LocalDateTime readAt
    );
}