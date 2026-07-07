package com.booking_service.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingMapDTO {

    // ID booking
    private Long bookingId;

    // Trạng thái booking, map-service chỉ cho chạy khi ON_THE_WAY
    private String status;

    // Provider xử lý booking
    private Long providerId;

    // Nhân viên được phân công, nếu có
    private Long staffUserId;

    // Vĩ độ vị trí khách hàng
    private Double customerLatitude;

    // Kinh độ vị trí khách hàng
    private Double customerLongitude;
}