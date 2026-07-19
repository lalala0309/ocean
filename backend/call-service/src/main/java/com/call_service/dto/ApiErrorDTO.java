package com.call_service.dto;

import java.time.LocalDateTime;

public record ApiErrorDTO(

        int status,

        String error,

        String message,

        LocalDateTime timestamp

) {
}