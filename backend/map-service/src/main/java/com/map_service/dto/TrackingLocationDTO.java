package com.map_service.dto;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TrackingLocationDTO {//Lưu Redis và gửi Realtime
    private Long bookingId;
    private Long moverUserId;
    private Double latitude;
    private Double longitude;
    private Double accuracy;
    /**
     * Khoảng cách đường chim bay từ người thực hiện tới khách.
     */
    private Double distanceToCustomerMeters;

    /**
     * Chỉ thể hiện điều kiện khoảng cách.
     * API arrival-check vẫn kiểm tra thêm accuracy và tuổi GPS.
     */
    private Boolean withinArrivalRadius;
    private Double speed;
    private Double heading;
    private LocalDateTime updatedAt;
}