package com.service_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ServiceResponseDTO {

    private Long serviceId;
    private Long categoryId;
    private Long providerId;

    private Long parentCategoryId;
    private String parentCategoryName;

    private String categoryName;
    private String name;

    private String imageUrl;
    private List<ServiceImageDTO> images;

    private String shortDescription;
    private String description;
    private String steps;
    private String notes;
    private String policy;
    private String condition;

    // ===== THỐNG KÊ DỊCH VỤ =====

    /**
     * Tổng số booking COMPLETED của tất cả package thuộc dịch vụ.
     */
    private Long bookingCount;

    /**
     * Tổng số đánh giá SAFE + VISIBLE.
     */
    private Long ratingCount;

    /**
     * Tổng điểm sao.
     */
    private Long ratingSum;

    /**
     * Điểm trung bình của toàn bộ đánh giá.
     */
    private BigDecimal ratingAvg;

    private Long rating1Count;
    private Long rating2Count;
    private Long rating3Count;
    private Long rating4Count;
    private Long rating5Count;

    // ===== GIẢM GIÁ HIỂN THỊ TRÊN CARD =====

    private Boolean hasDiscount;

    private String discountScope;

    private String discountType;

    private BigDecimal discountValue;

    private BigDecimal originalMinPrice;

    private BigDecimal discountedMinPrice;

    /**
     * Thời điểm kết thúc ưu đãi đang tạo ra
     * giá giảm hiển thị của dịch vụ.
     */
    private LocalDateTime discountEndAt;

    private Boolean isActive;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
