package com.booking_service.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import jakarta.persistence.Index;
import org.locationtech.jts.geom.Point;
import org.hibernate.annotations.BatchSize;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
        name = "bookings",
        indexes = {
                @Index(
                        name = "idx_booking_pending_deadline",
                        columnList = "status, response_deadline"
                ),
                @Index(
                        name = "idx_bookings_customer_updated",
                        columnList = "customer_id, updated_at, booking_id"
                ),
                @Index(
                        name = "idx_bookings_customer_status",
                        columnList = "customer_id, status"
                ),
                @Index(
                        name = "idx_bookings_customer_type_status",
                        columnList = "customer_id, booking_type, status"
                ),
                @Index(
                        name = "idx_bookings_provider_created",
                        columnList = "provider_id, created_at"
                ),
                @Index(
                        name = "idx_bookings_provider_status_completed",
                        columnList = "provider_id, status, completed_at"
                ),
                @Index(
                        name = "idx_bookings_provider_type_status_scheduled",
                        columnList = "provider_id, booking_type, status, scheduled_time"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Booking {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "booking_id")
    private Long bookingId;

    @Column(name = "customer_id", nullable = false)
    private Long customerId;
    @Column(name = "customer_name")
    private String customerName;
    @Column(name = "customer_phone")
    private String customerPhone;

    @Column(name = "provider_id", nullable = false)
    private Long providerId;
    @Column(name = "service_id", nullable = false)
    private Long serviceId;
    @Column(name = "package_id")
    private Long packageId;
    @Column(name = "service_name", nullable = false)
    private String serviceName;
    @Column(name = "package_name")
    private String packageName;

    @Column(name = "scheduled_time", nullable = false)
    private LocalDateTime scheduledTime;
    @Column(name = "booking_type", length = 20)
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private BookingType bookingType = BookingType.INSTANT;

    // JTS: X = longitude, Y = latitude.
    @Column(name = "customer_location", columnDefinition = "POINT SRID 4326")
    private Point customerLocation;
    @Column(name = "service_address", length = 500)
    private String serviceAddress;
    @Column(name = "address_note", length = 500)
    private String addressNote;
    @Column(columnDefinition = "TEXT")
    private String note;


    @Column(name = "pending_at")
    private LocalDateTime pendingAt;

    @Column(name = "response_deadline")
    private LocalDateTime responseDeadline;

    @Column(name = "cancellation_reason", length = 100)
    private String cancellationReason;


    @Column(name = "base_price", nullable = false)
    private BigDecimal basePrice;
    @Column(name = "has_discount", nullable = false)
    @Builder.Default
    private Boolean hasDiscount = false;
    @Column(name = "discount_scope", length = 50)
    private String discountScope;
    @Column(name = "discount_type", length = 50)
    private String discountType;
    @Column(name = "discount_value", precision = 15, scale = 2)
    private BigDecimal discountValue;
    @Column(name = "discount_amount", precision = 15, scale = 2)
    private BigDecimal discountAmount;
    @Column(name = "final_price", nullable = false, precision = 15, scale = 2)
    private BigDecimal finalPrice;
    @Column(name = "extra_fee")
    private BigDecimal extraFee;
    @Column(name = "total_price", nullable = false)
    private BigDecimal totalPrice;

    @Column(name = "payment_method")
    private String paymentMethod;
    @Enumerated(EnumType.STRING)
    @Column(
            name = "payment_status",
            nullable = false,
            length = 30
    )
    @Builder.Default
    private PaymentStatus paymentStatus = PaymentStatus.UNPAID;
    @Column(name = "service_category_name")
    private String serviceCategoryName;
    @Column(name = "duration_minutes")
    private Integer durationMinutes;
    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private BookingStatus status;

    @Column(name = "terms_version", length = 30)
    private String termsVersion;
    @Column(name = "terms_accepted_at")
    private LocalDateTime termsAcceptedAt;
    // =====================================================
    // THỜI GIAN TẠO VÀ CẬP NHẬT BOOKING
    // =====================================================

    @Column(
            name = "created_at",
            nullable = false,
            updatable = false
    )
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // Tự động gán thời gian khi tạo đơn
    @PrePersist
    public void onCreate() {

        LocalDateTime now = LocalDateTime.now();

        if (createdAt == null) {
            createdAt = now;
        }

        if (updatedAt == null) {
            updatedAt = now;
        }
    }

    // Tự động cập nhật thời gian khi thay đổi đơn
    @PreUpdate
    public void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

        @BatchSize(size = 50)
        @OneToMany(mappedBy = "booking")
        private List<BookingAssignment> assignments;
    @OneToMany(mappedBy = "booking")
    private List<BookingStatusLog> statusLogs;
    @OneToOne(mappedBy = "booking")
    private BookingCancellation cancellation;

    @Column(name = "completion_image_url", columnDefinition = "TEXT")
    private String completionImageUrl;
    @Column(name = "completed_at")
    private LocalDateTime completedAt;
    @Column(name = "reputation_action")
    @Enumerated(EnumType.STRING)
    private ReputationAction reputationAction;
    @Column(name = "reputation_processed_at")
    private LocalDateTime reputationProcessedAt;
}
