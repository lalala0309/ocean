package com.service_service.dto;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProviderInfoDTO {

    private Long profileId;
    private Long userId;
    private String shopName;
    private String avatarUrl;
    private String coverUrl;
    private BigDecimal ratingAvg;
    private Integer ratingCount;
    private Boolean isOpen;
    private String status;
}