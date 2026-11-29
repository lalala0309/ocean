
package com.booking_service.dto;

public record ProviderServiceAreaCheckDTO(
        Long providerId,
        String provinceCode,
        String communeCode,
        Boolean serviceable
) {
}
