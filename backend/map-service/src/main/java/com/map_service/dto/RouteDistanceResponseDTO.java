
package com.map_service.dto;

public record RouteDistanceResponseDTO(
        Long providerId,
        Long distanceMeters,
        Long durationSeconds
) {}
