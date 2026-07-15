package com.service_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.service_service.enums.DiscountScope;
import com.service_service.enums.DiscountType;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ServicePackageDiscountRequestDTO {

    /*
     * Bắt buộc khi scope = PACKAGE.
     */
    private Long packageId;

    /*
     * Bắt buộc khi scope = SERVICE.
     */
    private Long serviceId;

    @NotNull(message = "Phạm vi giảm giá không được để trống")
    private DiscountScope scope;

    @NotNull(message = "Loại giảm giá không được để trống")
    private DiscountType discountType;

    @NotNull(message = "Giá trị giảm không được để trống")
    @DecimalMin(value = "0.01", message = "Giá trị giảm phải lớn hơn 0")
    private BigDecimal value;

    @NotNull(message = "Thời gian bắt đầu không được để trống")
    private LocalDateTime startAt;

    @NotNull(message = "Thời gian kết thúc không được để trống")
    private LocalDateTime endAt;

    private Boolean isActive;
}
