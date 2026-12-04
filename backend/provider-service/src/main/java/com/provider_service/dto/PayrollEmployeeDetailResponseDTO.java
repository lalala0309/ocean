package com.provider_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PayrollEmployeeDetailResponseDTO {

    private Long employeeId;
    private String employeeName;
    private BigDecimal commissionRate;

    private LocalDateTime from;
    private LocalDateTime to;

    private Long orderCount;
    private BigDecimal totalBase;
    private BigDecimal totalCommission;
    private BigDecimal unpaidAmount;
    private BigDecimal paidAmount;

    private List<Item> items;

    @Data
    @Builder
    public static class Item {
        private Long commissionId;
        private Long bookingId;
        private LocalDateTime completedAt;
        private BigDecimal baseAmount;
        private BigDecimal commissionRate;
        private BigDecimal commissionAmount;
        private String payStatus;
        private LocalDateTime paidAt;
    }
}