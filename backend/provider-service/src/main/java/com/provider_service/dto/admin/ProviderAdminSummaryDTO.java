package com.provider_service.dto.admin;

import java.math.BigDecimal;
import java.time.LocalDateTime;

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
public class ProviderAdminSummaryDTO {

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

    private AddressInfo address;

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AddressInfo {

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
