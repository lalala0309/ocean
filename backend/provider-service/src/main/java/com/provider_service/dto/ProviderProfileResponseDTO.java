package com.provider_service.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ProviderProfileResponseDTO {

    private Long profileId;
    private Long userId;

    private String providerType;
    private String shopName;
    private String description;
    private String avatarUrl;
    private String coverUrl;
    private String shopPhone;

    private Long serviceCategoryId;
    private String serviceCategoryName;

    private String status;
    private String accountStatus;
    private Boolean isOpen;
    private BigDecimal ratingAvg;
    private Integer ratingCount;
    private Long bookingCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private String ownerFullName;
    private String ownerEmail;
    private String ownerPhone;
    private LocalDate ownerDateOfBirth;
    private String ownerGender;

    private String addressDetail;
    private String provinceCode;
    private String communeCode;
    private String fullAddress;
    private Integer experienceYears;
    private String experienceDescription;
}
