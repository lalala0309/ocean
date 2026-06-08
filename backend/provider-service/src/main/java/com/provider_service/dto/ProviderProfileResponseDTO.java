package com.provider_service.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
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
    private Boolean isOpen;
    private BigDecimal ratingAvg;
    private Integer ratingCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private String ownerFullName;
    private String ownerEmail;
    private String ownerPhone;
    private LocalDate ownerDateOfBirth;
    private String ownerGender;
}