
package com.search_service.dto;

import java.time.LocalDateTime;

public record MapServiceHistoryResponseDTO(
        Long historyId,
        String keyword,
        Long categoryId,
        String categoryName,
        Integer resultCount,
        Integer searchCount,
        LocalDateTime lastSearchedAt
) {
}
