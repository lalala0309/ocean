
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
public class StaffStatisticsHistoryDTO {

    // Mã đơn hàng
    private Long bookingId;

    // Tên dịch vụ và gói dịch vụ
    private String serviceName;
    private String packageName;

    // Tên khách hàng
    private String customerName;

    // Thời điểm hoàn thành
    private LocalDateTime completedAt;

    // Giá trị dịch vụ sau giảm giá
    private BigDecimal completedServiceValue;

    // Trạng thái đơn hàng
    private String bookingStatus;
}
