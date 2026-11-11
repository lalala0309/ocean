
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
public class StaffStatisticsChartPointDTO {

    // Ngày hoặc tháng thống kê
    private String period;

    // Số đơn hoàn thành
    private Long completedBookings;

    // Tổng giá trị dịch vụ hoàn thành
    private BigDecimal completedServiceValue;
}
