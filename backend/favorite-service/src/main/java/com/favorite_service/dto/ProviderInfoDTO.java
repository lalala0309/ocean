package com.favorite_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ProviderInfoDTO {
    private Long profileId;
    private Long userId;
    private String shopName;
    private String avatarUrl;
}