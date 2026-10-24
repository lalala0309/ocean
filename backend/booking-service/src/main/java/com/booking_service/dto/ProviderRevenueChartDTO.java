
package com.booking_service.dto;

import java.time.LocalDateTime;
import java.util.List;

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
public class ProviderRevenueChartDTO {

    private Long providerId;

    private LocalDateTime from;

    private LocalDateTime to;

    // DAY hoặc MONTH
    private String groupBy;

    // Dữ liệu các mốc thời gian
    private List<ProviderRevenueChartPointDTO> points;
}
