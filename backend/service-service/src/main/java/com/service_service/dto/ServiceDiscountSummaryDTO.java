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
public class ServiceDiscountSummaryDTO {

    private Long serviceId;

    private Boolean hasDiscount;

    private DiscountScope discountScope;

    private DiscountType discountType;

    private BigDecimal discountValue;

    /*
     * Giá gốc của package đang tạo ra mức giá thấp nhất sau giảm.
     */
    private BigDecimal originalMinPrice;

    /*
     * Giá thấp nhất thực tế sau khi xét tất cả package.
     */
    private BigDecimal discountedMinPrice;
    private LocalDateTime discountEndAt;
}
