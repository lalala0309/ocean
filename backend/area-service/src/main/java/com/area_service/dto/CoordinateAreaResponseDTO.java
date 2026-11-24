
package com.area_service.dto;

/**
 * Thông tin đơn vị hành chính được xác định
 * từ tọa độ GPS của khách hàng.
 */
public record CoordinateAreaResponseDTO(

        String provinceCode,

        String provinceName,

        String communeCode,

        String communeName

) {
}
