package com.map_service.dto;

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
public class ProviderEmployeeLocationDTO {

    private Long employeeId;
    private Long providerId;
    private Long userId;

    private String displayName;
    private String avatarUrl;
    private String workStatus;
    private Boolean isActive;

    private Boolean hasLocation;

    private Long bookingId;
    private Double latitude;
    private Double longitude;
    private LocalDateTime updatedAt;

    // Trạng thái theo dõi của nhân viên
    private String trackingStatus;

    // GPS hiện tại có còn được xem là realtime hay không
    private Boolean isLive;
}