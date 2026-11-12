
package com.search_service.dto;

import java.time.LocalDateTime;

public record MapAddressHistoryResponseDTO(
        Long historyId,
        String formattedAddress,
        String placeId,
        Double latitude,
        Double longitude,
        Integer selectedCount,
        LocalDateTime lastSelectedAt
) {
}
