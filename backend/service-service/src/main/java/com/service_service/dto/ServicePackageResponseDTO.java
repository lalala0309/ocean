package com.service_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ServicePackageResponseDTO {

    private Long packageId;
    private Long serviceId;
    private String serviceName;

    private String name;
    private String description;

    private BigDecimal basePrice;

    // ===== GIÁ SAU GIẢM =====

    private Boolean hasDiscount;

    private String discountScope;

    private String discountType;

    private BigDecimal discountValue;

    private BigDecimal originalPrice;

    private BigDecimal discountAmount;

    private BigDecimal discountedPrice;

    /**
     * Thời điểm bắt đầu của chương trình giảm giá
     * đang thực sự được áp dụng cho package.
     */
    private LocalDateTime discountStartAt;

    /**
     * Thời điểm kết thúc của chương trình giảm giá
     * đang thực sự được áp dụng cho package.
     *
     * Frontend dùng trường này để đếm ngược.
     */
    private LocalDateTime discountEndAt;

    private Integer durationMinutes;
    private String unit;

    // ===== STATISTICS =====

    private Long bookingCount;
    private Long ratingCount;
    private Long ratingSum;
    private BigDecimal ratingAvg;

    private Long rating1Count;
    private Long rating2Count;
    private Long rating3Count;
    private Long rating4Count;
    private Long rating5Count;

    private Boolean isActive;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
