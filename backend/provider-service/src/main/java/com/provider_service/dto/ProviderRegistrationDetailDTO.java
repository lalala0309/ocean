package com.provider_service.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ProviderRegistrationDetailDTO {
    private Long requestId;

    private Long ownerAuthId;
    private String fullName;
    private String email;
    private String phone;
    private LocalDate dateOfBirth;
    private String gender;

    private String providerType;
    private String shopName;
    private String shopPhone;
    private Long serviceCategoryId;

    private String status;
    private String rejectReason;
    private LocalDateTime createdAt;
    private LocalDateTime reviewedAt;
}