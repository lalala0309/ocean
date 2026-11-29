package com.search_service.dto.external;

public record ServiceSearchSuggestionDTO(

        Long serviceId,

        Long providerId,

        String name,

        String categoryName

) {
}