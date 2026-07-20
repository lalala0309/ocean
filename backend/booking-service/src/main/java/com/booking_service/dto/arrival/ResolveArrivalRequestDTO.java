package com.booking_service.dto.arrival;

import jakarta.validation.constraints.NotNull;

public record ResolveArrivalRequestDTO(

        @NotNull(message = "Tình huống xử lý không được để trống")
        ArrivalResolutionType resolutionType
) {
}