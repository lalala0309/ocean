package com.call_service.dto;

import java.time.LocalDateTime;

public record StompErrorDTO(

        String message,
        LocalDateTime timestamp

) {
}