package com.review_service.entity;

import java.time.LocalDateTime;
import java.util.List;

import com.review_service.enums.ModerationStatus;
import com.review_service.enums.ReviewStatus;
import jakarta.persistence.Index;
import jakarta.persistence.CascadeType;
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
@Table(
        name = "reviews",
        indexes = {
                @Index(
                        name = "idx_reviews_service_status_created",
                        columnList = "service_id, status, created_at"
                ),
                @Index(
                        name = "idx_reviews_provider_status",
                        columnList = "provider_id, status"
                ),
                @Index(
                        name = "idx_reviews_user_status_moderation",
                        columnList = "user_id, status, moderation_status"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "review_id")
    private Long reviewId;

    /**
     * Mỗi booking chỉ được đánh giá một lần.
     */
    @Column(name = "booking_id", nullable = false, unique = true)
    private Long bookingId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "provider_id", nullable = false)
    private Long providerId;

    /**
     * Dịch vụ được đánh giá.
     */
    @Column(name = "service_id", nullable = false)
    private Long serviceId;

    /**
     * Gói dịch vụ được sử dụng trong booking.
     *
     * Trường này cần thiết để:
     * - tính rating riêng cho package;
     * - tổng hợp rating của các package lên service;
     * - không phải gọi lại Booking Service khi thống kê.
     */
    @Column(name = "package_id")
    private Long packageId;

    @Column(name = "rating", nullable = false)
    private Integer rating;

    @Column(name = "comment", columnDefinition = "TEXT")
    private String comment;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private ReviewStatus status = ReviewStatus.PENDING;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "moderation_status", nullable = false)
    private ModerationStatus moderationStatus = ModerationStatus.NOT_SCANNED;

    @Builder.Default
    @Column(name = "helpful_count", nullable = false)
    private Integer helpfulCount = 0;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "review", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ReviewImage> images;

    @OneToOne(mappedBy = "review", cascade = CascadeType.ALL, orphanRemoval = true)
    private ReviewReply reply;

    @OneToOne(mappedBy = "review", cascade = CascadeType.ALL, orphanRemoval = true)
    private ReviewAiScore aiScore;
}
