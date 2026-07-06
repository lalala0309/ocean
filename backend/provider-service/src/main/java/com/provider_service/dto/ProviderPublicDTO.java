package com.provider_service.dto;

import lombok.*;

/**
 * DTO trả dữ liệu provider cho map-service.
 *
 * map-service cần userId để xác định ai là người được quyền gửi GPS.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProviderPublicDTO {

    private Long providerId;

    // userId thật của provider trong auth-service
    private Long userId;
    private String shopName;
    private String providerType;
}