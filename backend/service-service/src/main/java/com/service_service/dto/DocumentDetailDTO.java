package com.service_service.dto;

public record DocumentDetailDTO(

        String slug,

        String title,

        String description,

        String version,

        int order,

        String content

) {
}