
package com.provider_service.dto;

import java.time.LocalDate;
import java.util.List;

public record AvailableSlotsResponseDTO(
        LocalDate date,
        Integer durationMinutes,
        List<String> availableSlots
) {
}
