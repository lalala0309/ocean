
package com.provider_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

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
public class ProviderBookingStatisticsResponseDTO {

    private Long providerId;

    private LocalDateTime from;

    private LocalDateTime to;

    private Long completedBookings;

    private BigDecimal completedBookingValue;
}
