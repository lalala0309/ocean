
package com.search_service.dto;

public record MapServiceHistoryRequestDTO(
        String keyword,
        Long categoryId,
        String categoryName,
        Integer resultCount
) {
}
