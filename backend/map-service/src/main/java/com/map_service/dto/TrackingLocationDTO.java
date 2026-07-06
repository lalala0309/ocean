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
    private Double speed;
    private Double heading;
    private LocalDateTime updatedAt;
}