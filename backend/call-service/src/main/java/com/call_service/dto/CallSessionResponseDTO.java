package com.call_service.dto;

import com.call_service.entity.CallStatus;
import com.call_service.entity.CallType;

import java.time.LocalDateTime;

public record CallSessionResponseDTO(

        Long callSessionId,
        Long bookingId,
        Long callerId,
        Long receiverId,
        CallType callType,
        CallStatus status,
        LocalDateTime startedAt,
        LocalDateTime ringExpiresAt,
        LocalDateTime acceptedAt,
        LocalDateTime endedAt,
        Long endedById,
        Long durationSeconds
) {
}