
package com.search_service.dto;

public record MapAddressHistoryRequestDTO(
        String formattedAddress,
        String placeId,
        Double latitude,
        Double longitude
) {
}
