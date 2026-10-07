package com.search_service.dto;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProviderSearchItemDTO {

    private Long profileId;
    private Long userId;
    private Long serviceCategoryId;

    private String shopName;
    private String description;
    private String avatarUrl;
    private String coverUrl;
    private String phone;
    private String status;

    private Boolean isOpen;
    private Boolean currentOpen;

    private BigDecimal ratingAvg;
    private Integer ratingCount;

    private String provinceCode;
    private String communeCode;
    private String addressText;
}