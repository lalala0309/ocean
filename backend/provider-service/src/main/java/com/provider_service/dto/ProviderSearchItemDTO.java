package com.provider_service.dto;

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

    // Trạng thái mở cửa thực tế
    // Có xét lịch hoạt động
    private Boolean currentOpen;

    private BigDecimal ratingAvg;
    private Integer ratingCount;

    private String provinceCode;
    private String communeCode;
    private String addressText;

    // Constructor này giữ cho các query cũ trong Repository vẫn chạy
    public ProviderSearchItemDTO(
            Long profileId,
            Long userId,
            Long serviceCategoryId,
            String shopName,
            String description,
            String avatarUrl,
            String coverUrl,
            String phone,
            String status,
            Boolean isOpen,
            BigDecimal ratingAvg,
            Integer ratingCount,
            String provinceCode,
            String communeCode,
            String addressText) {

        this.profileId = profileId;
        this.userId = userId;
        this.serviceCategoryId = serviceCategoryId;

        this.shopName = shopName;
        this.description = description;
        this.avatarUrl = avatarUrl;
        this.coverUrl = coverUrl;
        this.phone = phone;
        this.status = status;

        this.isOpen = isOpen;

        // Chưa tính ở Repository
        this.currentOpen = null;

        this.ratingAvg = ratingAvg;
        this.ratingCount = ratingCount;

        this.provinceCode = provinceCode;
        this.communeCode = communeCode;
        this.addressText = addressText;
    }
}