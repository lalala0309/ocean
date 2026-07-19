package com.call_service.dto;

import com.call_service.entity.CallEventType;

public record CallRealtimeEventDTO(

        CallEventType eventType,
        CallSessionResponseDTO call

) {
}