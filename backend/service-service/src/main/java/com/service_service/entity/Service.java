package com.service_service.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "services")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Service {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "service_id")
    private Long serviceId;

    @Column(nullable = false)
    private String name;

    // ===== DESCRIPTION FIELDS =====

    @Column(name = "short_description", columnDefinition = "LONGTEXT")
    private String shortDescription;

    @Column(columnDefinition = "LONGTEXT")
    private String description;

    @Column(columnDefinition = "LONGTEXT")
    private String steps;

    @Column(columnDefinition = "LONGTEXT")
    private String notes;

    @Column(columnDefinition = "LONGTEXT")
    private String policy;

    @Column(name = "`condition`", columnDefinition = "LONGTEXT")
    private String condition;

    @Column(name = "image_url")
    private String imageUrl;

    // ===== STATISTICS =====

    /**
     * Tổng số booking của dịch vụ đã chuyển sang COMPLETED.
     *
     * Một booking thuộc package nào thì đồng thời:
     * - tăng bookingCount của package đó;
     * - tăng bookingCount của service chứa package đó.
     */
    @Builder.Default
    @Column(name = "booking_count", nullable = false)
    private Long bookingCount = 0L;

    /**
     * Tổng số đánh giá hợp lệ/đang hiển thị của tất cả package thuộc dịch vụ.
     */
    @Builder.Default
    @Column(name = "rating_count", nullable = false)
    private Long ratingCount = 0L;

    /**
     * Tổng số điểm sao của tất cả đánh giá.
     *
     * Ví dụ có các đánh giá 5, 4, 3 sao:
     * ratingSum = 12
     * ratingCount = 3
     * ratingAvg = 4.00
     */
    @Builder.Default
    @Column(name = "rating_sum", nullable = false)
    private Long ratingSum = 0L;

    /**
     * Điểm trung bình của toàn bộ đánh giá thuộc các package trong dịch vụ.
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
    @JoinColumn(name = "category_id")
    private ServiceCategory category;

    @OneToMany(mappedBy = "service")
    private List<ServicePackage> packages;

    @OneToMany(mappedBy = "service", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    private List<ServiceImage> images;
}
