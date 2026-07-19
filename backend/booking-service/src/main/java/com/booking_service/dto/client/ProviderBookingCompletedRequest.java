package com.booking_service.dto.client;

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
public class ProviderBookingCompletedRequest {

    private Long bookingId;

    private Long providerId;

    private Long employeeId;
}
