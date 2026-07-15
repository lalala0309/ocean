package com.service_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.service_service.enums.DiscountScope;
import com.service_service.enums.DiscountType;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ServicePackageDiscountResponseDTO {

    private Long packageDiscountId;

    private Long packageId;

    private Long serviceId;

    private DiscountScope scope;

    private DiscountType discountType;

    /*
     * Nếu PERCENT thì value là số phần trăm.
     * Nếu FIXED thì value là số tiền giảm.
     */
    private BigDecimal value;

    private LocalDateTime startAt;

    private LocalDateTime endAt;

    private Boolean isActive;

    private LocalDateTime createdAt;

    /*
     * Các trường tính toán khi lấy giảm giá của package.
     */
    private BigDecimal originalPrice;

    private BigDecimal discountAmount;

    private BigDecimal finalPrice;

    private Boolean currentlyEffective;
}
