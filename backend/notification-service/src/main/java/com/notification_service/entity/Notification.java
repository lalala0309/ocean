package com.notification_service.entity;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;


@Entity
@Table(
        name = "notifications",

        uniqueConstraints = {

                @UniqueConstraint(
                        name = "uk_notifications_event_recipient",
                        columnNames = {
                                "event_id",
                                "recipient_user_id"
                        }
                )
        },

        indexes = {

                @Index(
                        name = "idx_notifications_user_created",
                        columnList =
                                "recipient_user_id, created_at"
                ),

                @Index(
                        name = "idx_notifications_user_unread",
                        columnList =
                                "recipient_user_id, is_read, created_at"
                ),

                @Index(
                        name = "idx_notifications_user_category",
                        columnList =
                                "recipient_user_id, category, created_at"
                ),

                @Index(
                        name = "idx_notifications_reference",
                        columnList =
                                "reference_type, reference_id"
                ),

                @Index(
                        name = "idx_notifications_type",
                        columnList = "type"
                )
        }
)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Notification {


    // =========================================================
    // PRIMARY KEY
    // =========================================================

    @Id
    @GeneratedValue(
            strategy = GenerationType.IDENTITY
    )
    @Column(
            name = "notification_id"
    )
    private Long notificationId;


    // =========================================================
    // EVENT
    // =========================================================

    /*
     * UUID do service nguồn tạo.
     *
     * Ví dụ:
     * Booking Service phát BOOKING_ON_THE_WAY.
     *
     * eventId dùng để chống xử lý trùng
     * khi REST retry.
     */
    @Column(
            name = "event_id",
            nullable = false,
            length = 36
    )
    private String eventId;


    /*
     * Ví dụ:
     *
     * BOOKING_SERVICE
     * PAYMENT_SERVICE
     * COMPLAINT_SERVICE
     */
    @Column(
            name = "source_service",
            nullable = false,
            length = 50
    )
    private String sourceService;


    // =========================================================
    // RECIPIENT
    // =========================================================

    /*
     * authId của Customer từ AUTH-SERVICE.
     *
     * Không tạo Foreign Key sang Auth DB.
     */
    @Column(
            name = "recipient_user_id",
            nullable = false
    )
    private Long recipientUserId;


    // =========================================================
    // NOTIFICATION TYPE
    // =========================================================

    /*
     * Ví dụ:
     *
     * BOOKING_CONFIRMED
     * BOOKING_ON_THE_WAY
     * WALLET_TOPUP_SUCCESS
     * COMPLAINT_RESOLVED
     */
    @Column(
            name = "type",
            nullable = false,
            length = 80
    )
    private String type;


    /*
     * BOOKING
     * WALLET
     * COMPLAINT
     * CHAT
     * SYSTEM
     */
    @Column(
            name = "category",
            nullable = false,
            length = 30
    )
    private String category;


    // =========================================================
    // DISPLAY
    // =========================================================

    @Column(
            name = "title",
            nullable = false,
            length = 150
    )
    private String title;


    @Column(
            name = "content",
            nullable = false,
            length = 500
    )
    private String content;


    // =========================================================
    // REFERENCE
    // =========================================================

    /*
     * Ví dụ:
     *
     * BOOKING
     * WALLET_TRANSACTION
     * COMPLAINT
     */
    @Column(
            name = "reference_type",
            length = 30
    )
    private String referenceType;


    /*
     * bookingId
     * transactionId
     * complaintId
     */
    @Column(
            name = "reference_id"
    )
    private Long referenceId;


    // =========================================================
    // PRIORITY
    // =========================================================

    /*
     * NORMAL
     * IMPORTANT
     */
    @Column(
            name = "priority",
            nullable = false,
            length = 20
    )
    @Builder.Default
    private String priority = "NORMAL";


    // =========================================================
    // ACTION
    // =========================================================

    /*
     * Ví dụ:
     *
     * BOOKING_COMPLETION_CONFIRMING
     *
     * => Customer cần thực hiện xác nhận.
     */
    @Column(
            name = "action_required",
            nullable = false
    )
    @Builder.Default
    private Boolean actionRequired = false;


    /*
     * OPEN_BOOKING
     * CONFIRM_ARRIVAL
     * CONFIRM_COMPLETION
     * OPEN_WALLET_TRANSACTION
     * OPEN_COMPLAINT
     */
    @Column(
            name = "action_type",
            length = 50
    )
    private String actionType;


    /*
     * NULL
     * PENDING
     * COMPLETED
     * EXPIRED
     */
    @Column(
            name = "action_status",
            length = 20
    )
    private String actionStatus;


    // =========================================================
    // EXTRA DATA
    // =========================================================

    /*
     * Chỉ lưu dữ liệu hỗ trợ hiển thị.
     *
     * Ví dụ:
     *
     * {
     *   "bookingCode": "BK000123",
     *   "serviceName": "Vệ sinh máy lạnh"
     * }
     */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(
            name = "metadata",
            columnDefinition = "json"
    )
    @Builder.Default
    private Map<String, Object> metadata =
            new HashMap<>();


    // =========================================================
    // READ STATUS
    // =========================================================

    @Column(
            name = "is_read",
            nullable = false
    )
    @Builder.Default
    private Boolean isRead = false;


    @Column(
            name = "read_at"
    )
    private LocalDateTime readAt;


    // =========================================================
    // TIME
    // =========================================================

    /*
     * Thời điểm sự kiện nghiệp vụ xảy ra.
     *
     * Ví dụ:
     *
     * Staff bắt đầu di chuyển lúc 14:00.
     */
    @Column(
            name = "event_occurred_at",
            nullable = false
    )
    private LocalDateTime eventOccurredAt;


    /*
     * Thời điểm Notification Service
     * lưu notification.
     */
    @Column(
            name = "created_at",
            nullable = false,
            updatable = false
    )
    private LocalDateTime createdAt;


    // =========================================================
    // PRE PERSIST
    // =========================================================

    @PrePersist
    public void prePersist() {

        if (createdAt == null) {

            createdAt =
                    LocalDateTime.now();
        }

        if (isRead == null) {

            isRead = false;
        }

        if (actionRequired == null) {

            actionRequired = false;
        }

        if (priority == null
                || priority.isBlank()) {

            priority = "NORMAL";
        }
    }
}