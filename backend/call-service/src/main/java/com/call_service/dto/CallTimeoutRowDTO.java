package com.call_service.dto;

import java.time.LocalDateTime;

public record CallTimeoutRowDTO(

        Long callSessionId,

        LocalDateTime ringExpiresAt

) {
}