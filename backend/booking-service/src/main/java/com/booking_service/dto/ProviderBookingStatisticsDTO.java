
package com.booking_service.dto;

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
public class ProviderBookingStatisticsDTO {

    private Long providerId;

    private LocalDateTime from;

    private LocalDateTime to;

    // Tổng số đơn đã hoàn thành trong kỳ
    private Long completedBookings;

    // Tổng giá trị các đơn đã hoàn thành trong kỳ
    // Chưa trừ hoàn tiền, phí nền tảng
    private BigDecimal completedBookingValue;
}
