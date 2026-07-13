package com.service_service.dto.statistics;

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
public class ServiceStatisticsResponse {

    private Long serviceId;

    private Long bookingCount;

    private Integer ratingCount;

    private BigDecimal ratingAvg;
}
