
package com.provider_service.dto;

/**
 * Ket qua kiem tra khu vuc phuc vu noi bo.
 */
public record InternalServiceAreaEligibilityDTO(
        Long providerId,
        String provinceCode,
        String communeCode,
        boolean serviceable
) {
}
