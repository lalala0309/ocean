package com.map_service.dto;

import lombok.*;

/**
 * DTO nhận dữ liệu từ booking-service.
 *
 * Đây không phải entity, không lưu database.
 * Chỉ dùng để map-service đọc dữ liệu booking cần thiết cho Map Live.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingMapDTO {

    private Long bookingId;

    // Trạng thái booking, Map Live chỉ chạy khi status = ON_THE_WAY
    private String status;

    // ID provider xử lý booking
    private Long providerId;

    /**
     * ID user của nhân viên được phân công.
     *
     * Nếu provider là cửa hàng và đã phân công nhân viên:
     * staffUserId != null
     *
     * Nếu provider là cá nhân:
     * staffUserId == null
     */
    private Long staffUserId;

    // Vĩ độ vị trí khách hàng
    private Double customerLatitude;

    // Kinh độ vị trí khách hàng
    private Double customerLongitude;
}