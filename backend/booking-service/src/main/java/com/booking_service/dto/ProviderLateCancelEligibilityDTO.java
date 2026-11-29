
package com.booking_service.dto;

import java.time.LocalDateTime;

public record ProviderLateCancelEligibilityDTO(
        boolean eligible,
        LocalDateTime scheduledTime,
        LocalDateTime freeCancelFrom,
        LocalDateTime providerReportedAt,
        String message
) {}
