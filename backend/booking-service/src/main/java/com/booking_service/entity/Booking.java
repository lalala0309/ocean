
package com.booking_service.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.locationtech.jts.geom.Point;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "bookings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Booking {

    // =========================================
    // BOOKING ID
    // =========================================

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "booking_id")
    private Long bookingId;

    // =========================================
    // KHÁCH HÀNG
    // =========================================

    @Column(name = "customer_id", nullable = false)
    private Long customerId;

    @Column(name = "customer_name")
    private String customerName;

    @Column(name = "customer_phone")
    private String customerPhone;

    // =========================================
    // PROVIDER - SERVICE - PACKAGE
    // =========================================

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

    // =========================================
    // THỜI GIAN
    // =========================================

    @Column(name = "scheduled_time", nullable = false)
    private LocalDateTime scheduledTime;

    // =========================================
    // ĐỊA CHỈ THỰC HIỆN DỊCH VỤ
    // =========================================

    /*
     * Vị trí do khách xác nhận trên bản đồ.
     *
     * X = longitude
     * Y = latitude
     *
     * Map Service hiện tại sử dụng trường này
     * làm điểm đến của người thực hiện.
     */
    @Column(
            name = "customer_location",
            columnDefinition = "POINT SRID 4326"
    )
    private Point customerLocation;

    /*
     * Địa chỉ dạng văn bản đã được khách xác nhận.
     *
     * Cho phép NULL để không ảnh hưởng
     * các Booking đã tạo trước khi cập nhật.
     */
    @Column(name = "service_address", length = 500)
    private String serviceAddress;

    /*
     * Hướng dẫn tìm địa điểm thực hiện.
     * Không thay thế trường note hiện có.
     */
    @Column(name = "address_note", length = 500)
    private String addressNote;

    // =========================================
    // GHI CHÚ DỊCH VỤ
    // =========================================

    @Column(columnDefinition = "TEXT")
    private String note;

    // =========================================
    // GIÁ VÀ KHUYẾN MÃI
    // =========================================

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

    @Column(
            name = "final_price",
            nullable = false,
            precision = 15,
            scale = 2
    )
    private BigDecimal finalPrice;

    @Column(name = "extra_fee")
    private BigDecimal extraFee;

    @Column(name = "total_price", nullable = false)
    private BigDecimal totalPrice;

    // =========================================
    // THANH TOÁN
    // =========================================

    @Column(name = "payment_method")
    private String paymentMethod;

    @Column(name = "payment_status", nullable = false)
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private PaymentStatus paymentStatus = PaymentStatus.UNPAID;

    // =========================================
    // THÔNG TIN DỊCH VỤ
    // =========================================

    @Column(name = "service_category_name")
    private String serviceCategoryName;

    @Column(name = "duration_minutes")
    private Integer durationMinutes;

    // =========================================
    // TRẠNG THÁI BOOKING
    // =========================================

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private BookingStatus status;

    // =========================================
        // ĐIỀU KHOẢN ĐẶT DỊCH VỤ
        // =========================================

        // Phiên bản điều khoản đã chấp thuận
        @Column(name = "terms_version", length = 30)
        private String termsVersion;

        // Thời điểm khách xác nhận đồng ý
        @Column(name = "terms_accepted_at")
        private LocalDateTime termsAcceptedAt;

    // =========================================
    // THỜI GIAN HỆ THỐNG
    // =========================================

    @Column(
            name = "created_at",
            insertable = false,
            updatable = false
    )
    private LocalDateTime createdAt;

    @Column(
            name = "updated_at",
            insertable = false,
            updatable = false
    )
    private LocalDateTime updatedAt;

    // =========================================
    // QUAN HỆ
    // =========================================

    @OneToMany(mappedBy = "booking")
    private List<BookingAssignment> assignments;

    @OneToMany(mappedBy = "booking")
    private List<BookingStatusLog> statusLogs;

    @OneToOne(mappedBy = "booking")
    private BookingCancellation cancellation;

    // =========================================
    // NGHIỆM THU DỊCH VỤ
    // =========================================

    @Column(
            name = "completion_image_url",
            columnDefinition = "TEXT"
    )
    private String completionImageUrl;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    // =========================================
    // ĐIỂM UY TÍN KHÁCH HÀNG
    // =========================================

    @Column(name = "reputation_action")
    @Enumerated(EnumType.STRING)
    private ReputationAction reputationAction;

    @Column(name = "reputation_processed_at")
    private LocalDateTime reputationProcessedAt;
}
