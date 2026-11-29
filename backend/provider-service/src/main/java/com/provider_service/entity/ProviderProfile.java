package com.provider_service.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "provider_profiles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProviderProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "profile_id")
    private Long profileId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "registration_request_id")
    private Long registrationRequestId;

    @Column(name = "service_category_id")
    private Long serviceCategoryId;

    @Column(name = "provider_type", nullable = false)
    private String providerType;

    @Column(name = "shop_name", nullable = false)
    private String shopName;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "avatar_url", columnDefinition = "LONGTEXT")
    private String avatarUrl;

    @Column(name = "cover_url", columnDefinition = "LONGTEXT")
    private String coverUrl;

    private String phone;

    @Column(nullable = false)
    private String status;

    @Column(name = "is_open")
    private Boolean isOpen;

    @Column(name = "booking_count", nullable = false)
    @Builder.Default
    private Long bookingCount = 0L;

    @Column(name = "rating_sum", nullable = false)
    @Builder.Default
    private Long ratingSum = 0L;

    @Column(name = "rating_avg", precision = 3, scale = 2, nullable = false)
    @Builder.Default
    private BigDecimal ratingAvg = BigDecimal.ZERO;

    @Column(name = "rating_count", nullable = false)
    @Builder.Default
    private Integer ratingCount = 0;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "experience_years")
    private Integer experienceYears;

    @Column(name = "experience_description", columnDefinition = "TEXT")
    private String experienceDescription;

    @Column(name = "default_commission_rate", precision = 5, scale = 2,
            columnDefinition = "DECIMAL(5,2) NOT NULL DEFAULT 10.00")
    @Builder.Default
    private BigDecimal defaultCommissionRate = new BigDecimal("10.00");

}
