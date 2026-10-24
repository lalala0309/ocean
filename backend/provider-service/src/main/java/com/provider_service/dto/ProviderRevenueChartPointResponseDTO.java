
package com.provider_service.dto;

import java.math.BigDecimal;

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
public class ProviderRevenueChartPointResponseDTO {

    private String period;

    private Long completedBookings;

    private BigDecimal completedBookingValue;
}
