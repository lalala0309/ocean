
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
public class StaffStatisticsResponseDTO {

    // Tổng đơn được phân công trong kỳ
    private Long assignedBookings;

    // Tổng đơn hoàn thành trong kỳ
    private Long completedBookings;

    // Tổng giá trị dịch vụ đã hoàn thành
    private BigDecimal completedServiceValue;

}
