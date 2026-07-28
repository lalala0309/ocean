package com.chatbot_service.dto;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CandidatePackageDTO {

    private Long packageId;

    private String packageName;

    private String description;

    private BigDecimal basePrice;

    private Integer durationMinutes;

    private String unit;

    private Double ratingAvg;

    private Long bookingCount;

    private Long providerId;

    private String providerName;
}