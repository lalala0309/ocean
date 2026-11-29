package com.booking_service.exception;

import java.time.LocalDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiErrorResponse> handleResponseStatusException(
            ResponseStatusException exception) {
        int status = exception.getStatusCode().value();
        String message = exception.getReason() == null
                ? "Yêu cầu không hợp lệ."
                : exception.getReason();
        HttpStatus knownStatus = HttpStatus.resolve(status);
        String error = knownStatus != null ? knownStatus.name() : "HTTP_ERROR";
        return ResponseEntity.status(exception.getStatusCode())
                .body(new ApiErrorResponse(status, error, message, LocalDateTime.now()));
    }

    @ExceptionHandler(SecurityException.class)
    public ResponseEntity<ApiErrorResponse> handleSecurityException(SecurityException exception) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(new ApiErrorResponse(403, "FORBIDDEN", exception.getMessage(), LocalDateTime.now()));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ApiErrorResponse> handleIllegalStateException(IllegalStateException exception) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ApiErrorResponse(409, "CONFLICT", exception.getMessage(), LocalDateTime.now()));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleUnexpectedException(Exception exception) {
        System.err.println("====================================");
System.err.println("[ERROR TYPE] " + exception.getClass().getName());
System.err.println("[ERROR MESSAGE] " + exception.getMessage());

Throwable rootCause = exception;

while (rootCause.getCause() != null
        && rootCause.getCause() != rootCause) {
    rootCause = rootCause.getCause();
}

System.err.println("[ROOT CAUSE TYPE] " + rootCause.getClass().getName());
System.err.println("[ROOT CAUSE MESSAGE] " + rootCause.getMessage());
System.err.println("====================================");
        exception.printStackTrace();
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ApiErrorResponse(500, "INTERNAL_SERVER_ERROR",
                        "Lỗi hệ thống khi xử lý yêu cầu.", LocalDateTime.now()));
    }

    public record ApiErrorResponse(int status, String error, String message, LocalDateTime timestamp) {
    }
}
