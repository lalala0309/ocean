
package com.booking_service.dto;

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
public class ProviderRevenueChartPointDTO {

    // Ngày (yyyy-MM-dd) hoặc tháng (yyyy-MM)
    private String period;

    // Số đơn hoàn thành trong mốc thời gian
    private Long completedBookings;

    // Tổng giá trị đơn hoàn thành
    private BigDecimal completedBookingValue;
}
