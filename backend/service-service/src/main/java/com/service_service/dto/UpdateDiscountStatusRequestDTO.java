package com.service_service.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UpdateDiscountStatusRequestDTO {

    @NotNull(message = "Trạng thái không được để trống")
    private Boolean isActive;
}
