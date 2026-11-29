package com.provider_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PayrollOverviewResponseDTO {

    private LocalDateTime from;
    private LocalDateTime to;

    private Long totalOrders;
    private BigDecimal totalCommission;
    private BigDecimal totalUnpaid;
    private BigDecimal totalPaid;

    private List<Row> rows;

    @Data
    @Builder
    public static class Row {
        private Long employeeId;
        private String employeeName;
        private String avatarUrl;
        private BigDecimal commissionRate;
        private Long orderCount;
        private BigDecimal totalBase;
        private BigDecimal totalCommission;
        private BigDecimal unpaidAmount;
        private BigDecimal paidAmount;
    }
}