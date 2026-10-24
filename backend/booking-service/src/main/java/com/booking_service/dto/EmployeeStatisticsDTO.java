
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
public class EmployeeStatisticsDTO {

    // ID nhân viên
    private Long employeeId;

    // Số đơn được phân công trong kỳ
    private Long assignedBookings;

    // Số đơn hoàn thành trong kỳ
    private Long completedBookings;

    // Tổng giá trị đơn hoàn thành
    private BigDecimal completedBookingValue;
}
