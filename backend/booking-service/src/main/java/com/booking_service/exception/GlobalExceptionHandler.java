
package com.booking_service.exception;

import java.time.LocalDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    // =========================================
    // RESPONSE STATUS EXCEPTION
    // =========================================

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiErrorResponse>
    handleResponseStatusException(
            ResponseStatusException exception
    ) {

        int statusCode =
                exception.getStatusCode().value();

        String message =
                exception.getReason() == null
                        ? "Yêu cầu không hợp lệ."
                        : exception.getReason();

        return ResponseEntity
                .status(exception.getStatusCode())
                .body(
                        new ApiErrorResponse(
                                statusCode,
                                exception.getStatusCode().toString(),
                                message,
                                LocalDateTime.now()
                        )
                );
    }

    // =========================================
    // SECURITY EXCEPTION
    // =========================================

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

    // =========================================
    // ILLEGAL STATE EXCEPTION
    // =========================================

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

    // =========================================
    // UNEXPECTED EXCEPTION
    // =========================================

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse>
    handleUnexpectedException(
            Exception exception
    ) {

        exception.printStackTrace();

        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(
                        new ApiErrorResponse(
                                HttpStatus.INTERNAL_SERVER_ERROR.value(),
                                "INTERNAL_SERVER_ERROR",
                                "Lỗi hệ thống khi xử lý yêu cầu.",
                                LocalDateTime.now()
                        )
                );
    }

    // =========================================
    // ERROR RESPONSE
    // =========================================

    public record ApiErrorResponse(
            int status,
            String error,
            String message,
            LocalDateTime timestamp
    ) {
    }
}
