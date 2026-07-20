package com.booking_service.dto.map;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ArrivalCheckResponseDTO {

    private Long bookingId;
    private Long moverUserId;

    private Double latitude;
    private Double longitude;
    private Double accuracy;

    private Double distanceMeters;
    private Boolean withinArrivalRadius;
    private Boolean allowed;

    private LocalDateTime gpsUpdatedAt;
    private String reason;
}