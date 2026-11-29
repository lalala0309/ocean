package com.provider_service.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ProviderEmployeeResponseDTO {

    private Long employeeId;
    private Long providerId;
    private Long userId;

    private String displayName;
    private String avatarUrl;
    private String coverUrl;
    private String workStatus;
    private Boolean isActive;

    private LocalDateTime joinedAt;
    private LocalDateTime leftAt;
    private LocalDateTime updatedAt;

    private String fullName;
    private String email;
    private String phone;
    private String gender;
    private LocalDate dateOfBirth;
    private String shopName;

    private BigDecimal ratingAvg;
    private Integer ratingCount;
    private Long bookingCount;
    private BigDecimal commissionRate;
}
