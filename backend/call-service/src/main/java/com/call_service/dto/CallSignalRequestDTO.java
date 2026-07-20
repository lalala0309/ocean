package com.call_service.dto;

import com.call_service.entity.SignalType;

import jakarta.validation.constraints.NotNull;

public record CallSignalRequestDTO(

        @NotNull(
                message = "callSessionId không được để trống"
        )
        Long callSessionId,

        @NotNull(
                message = "signalType không được để trống"
        )
        SignalType signalType,

        @NotNull(
                message = "payload signal không được để trống"
        )
        Object payload

) {
}