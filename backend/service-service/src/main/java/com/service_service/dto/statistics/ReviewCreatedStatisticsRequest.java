package com.service_service.dto.statistics;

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
public class ReviewCreatedStatisticsRequest {

    /**
     * Dùng để chống cộng trùng.
     */
    private Long reviewId;

    private Long serviceId;

    /**
     * Có thể null với dữ liệu review cũ.
     */
    private Long packageId;

    private Integer rating;
}
