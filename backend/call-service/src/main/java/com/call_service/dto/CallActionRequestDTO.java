package com.call_service.dto;

import jakarta.validation.constraints.NotNull;

public record CallActionRequestDTO(

        @NotNull(
                message = "callSessionId không được để trống"
        )
        Long callSessionId

) {
}