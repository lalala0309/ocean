package com.service_service.dto;

public record DocumentSummaryDTO(

        String slug,

        String title,

        String description,

        String version,

        int order

) {
}