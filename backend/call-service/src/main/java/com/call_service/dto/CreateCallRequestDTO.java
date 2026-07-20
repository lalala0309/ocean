package com.call_service.dto;

import com.call_service.entity.CallType;

import jakarta.validation.constraints.NotNull;

public record CreateCallRequestDTO(

        @NotNull(
                message = "bookingId không được để trống"
        )
        Long bookingId,

        CallType callType

) {
}