package com.call_service.dto;

import com.call_service.entity.CallType;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateCallRequestDTO(

        @NotNull(
                message = "bookingId không được để trống"
        )
        Long bookingId,

        CallType callType,

        @NotBlank(
                message = "Thiếu phiên kết nối cuộc gọi"
        )
        @Size(max = 128)
        String socketSessionId

) {
}