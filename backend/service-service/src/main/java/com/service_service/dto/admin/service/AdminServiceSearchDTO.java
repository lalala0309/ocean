package com.service_service.dto.admin.service;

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
public class AdminServiceSearchDTO {

    private Long serviceId;

    private String name;

    private String shortDescription;

    private String imageUrl;

    private Long providerId;

    private Long categoryId;

    private String categoryName;

    private Long parentCategoryId;

    private String parentCategoryName;

    private BigDecimal minPrice;

    private BigDecimal ratingAvg;

    private Long ratingCount;

    private Long bookingCount;

    private LocalDateTime createdAt;
}
