
package com.booking_service.dto;

/**
 * Ket qua kiem tra khu vuc phuc vu
 * cua Provider tai vi tri khach chon.
 */
public record ServiceAreaEligibilityResponseDTO(

        Long providerId,

        String provinceCode,

        String provinceName,

        String communeCode,

        String communeName,

        boolean serviceable,

        String message

) {
}
