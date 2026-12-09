package com.search_service.dto.external;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

@Data
public class ServiceResponseDTO {

    private Long serviceId;
    private Long providerId;

    private Long categoryId;
    private String categoryName;

    private String name;
    private String imageUrl;

    private String shortDescription;
    private String description;

    /*
     * Thống kê của chính dịch vụ.
     */
    private Long bookingCount;
    private Long ratingCount;
    private BigDecimal ratingAvg;

    /*
     * Giảm giá do service-service tính.
     */
    private Boolean hasDiscount;

    private String discountScope;

    private String discountType;

    private BigDecimal discountValue;

    private BigDecimal originalMinPrice;
    private LocalDateTime discountEndAt;

    private BigDecimal discountedMinPrice;

    private Boolean isActive;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;


    private Long parentCategoryId;

    private String parentCategoryName;

}
