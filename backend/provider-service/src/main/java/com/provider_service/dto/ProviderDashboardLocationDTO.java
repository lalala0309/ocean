package com.provider_service.dto;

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
public class ProviderDashboardLocationDTO {

    private Long profileId;
    private Long userId;

    private String providerType;
    private String shopName;

    private Double latitude;
    private Double longitude;

    private String source;

    private LocalDateTime updatedAt;
}