package com.map_service.dto;

import lombok.*;

/**
 * DTO nhận dữ liệu từ provider-service.
 *
 * map-service cần userId của provider để xác định:
 * provider cá nhân nào được quyền gửi GPS.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProviderPublicDTO {

    private Long providerId;

    // ID user thật của provider trong auth-service
    private Long userId;
    private String shopName;
    private String providerType;
}