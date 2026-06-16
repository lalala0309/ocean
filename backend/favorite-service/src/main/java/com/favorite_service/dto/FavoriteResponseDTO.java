package com.favorite_service.dto;

import java.time.LocalDateTime;

import com.favorite_service.enums.FavoriteType;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FavoriteResponseDTO {

    private Long favoriteId;

    private Long authId;

    private Long targetId;

    private FavoriteType targetType;

    private Long providerId;

    private Long serviceId;

    private LocalDateTime createdAt;
}