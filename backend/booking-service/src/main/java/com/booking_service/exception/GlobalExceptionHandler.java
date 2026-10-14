package com.booking_service.exception;

import java.time.LocalDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(SecurityException.class)
    public ResponseEntity<ApiErrorResponse>
    handleSecurityException(
            SecurityException exception
    ) {
        return ResponseEntity
                .status(HttpStatus.FORBIDDEN)
                .body(
                        new ApiErrorResponse(
                                HttpStatus.FORBIDDEN.value(),
                                "FORBIDDEN",
                                exception.getMessage(),
                                LocalDateTime.now()
                        )
                );
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ApiErrorResponse>
    handleIllegalStateException(
            IllegalStateException exception
    ) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(
                        new ApiErrorResponse(
                                HttpStatus.CONFLICT.value(),
                                "CONFLICT",
                                exception.getMessage(),
                                LocalDateTime.now()
                        )
                );
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiErrorResponse> handleResponseStatusException(
                ResponseStatusException exception
    ) {
        int status = exception.getStatusCode().value();

        String error = HttpStatus.resolve(status) != null
                ? HttpStatus.resolve(status).name()
                : "HTTP_ERROR";

        String message = exception.getReason() != null
                ? exception.getReason()
                : "Yêu cầu không hợp lệ";

        return ResponseEntity
                .status(exception.getStatusCode())
                .body(
                        new ApiErrorResponse(
                                status,
                                error,
                                message,
                                LocalDateTime.now()
                        )
                );
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse>
    handleUnexpectedException(
            Exception exception
    ) {
        exception.printStackTrace();

        return ResponseEntity
                .status(
                        HttpStatus.INTERNAL_SERVER_ERROR
                )
                .body(
                        new ApiErrorResponse(
                                HttpStatus
                                        .INTERNAL_SERVER_ERROR
                                        .value(),
                                "INTERNAL_SERVER_ERROR",
                                exception.getMessage() == null
                                        ? "Lỗi hệ thống"
                                        : exception.getMessage(),
                                LocalDateTime.now()
                        )
                );
    }

    public record ApiErrorResponse(
            int status,
            String error,
            String message,
            LocalDateTime timestamp
    ) {
    }
}