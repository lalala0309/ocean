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
public class BookingCompletedStatisticsRequest {

    /**
     * Dùng để chống cộng trùng.
     */
    private Long bookingId;

    private Long serviceId;

    /**
     * Có thể null nếu booking không chọn package.
     */
    private Long packageId;
}
