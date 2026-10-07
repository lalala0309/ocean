package com.service_service.dto.admin.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminServiceDetailResponseDTO {

    private ServiceInfo service;

    private CategoryInfo category;

    private List<ServiceImageInfo> images;

    private List<ServicePackageInfo> packages;

    private List<DiscountInfo> discounts;

    private ProviderInfo provider;

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ServiceInfo {

        private Long serviceId;
        private Long categoryId;

        private String name;

        private String description;
        private String shortDescription;

        private String steps;
        private String notes;
        private String policy;
        private String condition;

        private String imageUrl;

        private Boolean isActive;

        private Long bookingCount;

        private Long rating1Count;
        private Long rating2Count;
        private Long rating3Count;
        private Long rating4Count;
        private Long rating5Count;

        private BigDecimal ratingAvg;

        private Long ratingCount;
        private Long ratingSum;

        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CategoryInfo {

        private Long categoryId;

        private Long parentId;

        private String name;

        private String description;

        private Boolean isActive;

        private Long providerId;

        private LocalDateTime createdAt;

        private ParentCategoryInfo parent;
    }

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ParentCategoryInfo {

        private Long categoryId;

        private String name;

        private String description;

        private Boolean isActive;
    }

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ServiceImageInfo {

        private Long imageId;

        private Long serviceId;

        private String imageUrl;

        private String caption;

        private Integer sortOrder;

        private LocalDateTime createdAt;
    }

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ServicePackageInfo {

        private Long packageId;

        private Long serviceId;

        private Long providerId;

        private String name;

        private String description;

        private BigDecimal basePrice;

        private Integer durationMinutes;

        private String unit;

        private Boolean isActive;

        private Long bookingCount;

        private Long rating1Count;
        private Long rating2Count;
        private Long rating3Count;
        private Long rating4Count;
        private Long rating5Count;

        private BigDecimal ratingAvg;

        private Long ratingCount;
        private Long ratingSum;

        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DiscountInfo {

        private Long packageDiscountId;

        private Long packageId;

        private Long serviceId;

        private String discountType;

        private BigDecimal value;

        private LocalDateTime startAt;
        private LocalDateTime endAt;

        private Boolean isActive;

        private String scope;

        private LocalDateTime createdAt;
    }

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProviderInfo {

        private Long profileId;

        private Long userId;

        private String providerType;

        private String shopName;

        private String description;

        private String avatarUrl;
        private String coverUrl;

        private String phone;

        private String status;

        private Boolean isOpen;

        private BigDecimal ratingAvg;

        private Integer ratingCount;

        private Long bookingCount;
        private Long ratingSum;

        private Long serviceCategoryId;

        private String experienceDescription;

        private Integer experienceYears;

        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;

        private ProviderAddressInfo address;
    }

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProviderAddressInfo {

        private Long addressId;

        private String locationType;

        private String addressText;

        private String communeCode;
        private String communeName;

        private String provinceCode;
        private String provinceName;

        private String fullAddress;

        private Boolean isPrimary;

        private String note;
    }
}
