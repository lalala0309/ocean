package com.booking_service.dto.call;

import java.time.LocalDateTime;

import lombok.Data;

@Data
public class ArrivalCallEvidenceResponseDTO {

    private Long bookingId;

    private Long executorId;

    private Long customerId;

    private LocalDateTime fromTime;

    private LocalDateTime toTime;

    private long totalCallCount;

    private long validCallCount;

    private long missedCount;

    private long rejectedCount;

    private long answeredCount;

    private long callerCancelledCount;

    public boolean hasAtLeastThreeValidCalls() {
        return validCallCount >= 3;
    }
}