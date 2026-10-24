package com.map_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;


@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BookingStaffNearbyRequestDTO {

    private Double distanceMeters;

    private Double accuracyMeters;

    private Long moverUserId;
}