package com.service_service.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "service_packages")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ServicePackage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "package_id")
    private Long packageId;

    @Column(nullable = false)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "base_price")
    private BigDecimal basePrice;

    @Column(name = "duration_minutes")
    private Integer durationMinutes;

    private String unit;

    @Column(name = "provider_id")
    private Long providerId;

    // ===== STATISTICS =====

    /**
     * Tổng số booking sử dụng package này và đã hoàn thành.
     */
    @Builder.Default
    @Column(name = "booking_count", nullable = false)
    private Long bookingCount = 0L;

    /**
     * Tổng số đánh giá hợp lệ/đang hiển thị của package.
     */
    @Builder.Default
    @Column(name = "rating_count", nullable = false)
    private Long ratingCount = 0L;

    /**
     * Tổng điểm sao của package.
     */
    @Builder.Default
    @Column(name = "rating_sum", nullable = false)
    private Long ratingSum = 0L;

    /**
     * Điểm trung bình của package.
     */
    @Builder.Default
    @Column(name = "rating_avg", nullable = false, precision = 3, scale = 2)
    private BigDecimal ratingAvg = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "rating_1_count", nullable = false)
    private Long rating1Count = 0L;

    @Builder.Default
    @Column(name = "rating_2_count", nullable = false)
    private Long rating2Count = 0L;

    @Builder.Default
    @Column(name = "rating_3_count", nullable = false)
    private Long rating3Count = 0L;

    @Builder.Default
    @Column(name = "rating_4_count", nullable = false)
    private Long rating4Count = 0L;

    @Builder.Default
    @Column(name = "rating_5_count", nullable = false)
    private Long rating5Count = 0L;

    // ===== SYSTEM FIELDS =====

    @Builder.Default
    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // ===== RELATIONS =====

    @ManyToOne
    @JoinColumn(name = "service_id", nullable = false)
    private Service service;

    @OneToMany(mappedBy = "servicePackage")
    private List<ServicePackageImage> images;

    @OneToMany(mappedBy = "servicePackage")
    private List<ServicePackageDiscount> discounts;
}
