package com.call_service.dto;

import com.call_service.entity.SignalType;

public record CallSignalResponseDTO(
        Long callSessionId,
        Long senderId,
        SignalType signalType,
        Object payload
) {
}