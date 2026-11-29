
package com.search_service.dto;

import java.util.List;

public record RouteDistanceRequestDTO(
        Double destinationLatitude,
        Double destinationLongitude,
        List<OriginDTO> origins
) {
    public record OriginDTO(
            Long providerId,
            Double latitude,
            Double longitude
    ) {}
}
