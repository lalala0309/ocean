package com.service_service.dto;

public record ServiceSearchSuggestionDTO(

        Long serviceId,

        Long providerId,

        String name,

        String categoryName

) {
}