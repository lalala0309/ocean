package com.call_service.exception;

import com.call_service.dto.ApiErrorDTO;

import java.time.LocalDateTime;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(
            CallForbiddenException.class
    )
    public ResponseEntity<ApiErrorDTO>
    handleForbidden(
            CallForbiddenException exception
    ) {
        return buildErrorResponse(
                HttpStatus.FORBIDDEN,
                exception.getMessage()
        );
    }

    @ExceptionHandler(
            CallConflictException.class
    )
    public ResponseEntity<ApiErrorDTO>
    handleConflict(
            CallConflictException exception
    ) {
        return buildErrorResponse(
                HttpStatus.CONFLICT,
                exception.getMessage()
        );
    }

    @ExceptionHandler(
            ResourceNotFoundException.class
    )
    public ResponseEntity<ApiErrorDTO>
    handleNotFound(
            ResourceNotFoundException exception
    ) {
        return buildErrorResponse(
                HttpStatus.NOT_FOUND,
                exception.getMessage()
        );
    }

    @ExceptionHandler(
            DataIntegrityViolationException.class
    )
    public ResponseEntity<ApiErrorDTO>
    handleDataIntegrityViolation(
            DataIntegrityViolationException exception
    ) {
        return buildErrorResponse(
                HttpStatus.CONFLICT,
                "Booking này đang có cuộc gọi hoạt động"
        );
    }

    @ExceptionHandler(
            MethodArgumentNotValidException.class
    )
    public ResponseEntity<ApiErrorDTO>
    handleValidation(
            MethodArgumentNotValidException exception
    ) {
        String message =
                exception
                        .getBindingResult()
                        .getFieldErrors()
                        .stream()
                        .findFirst()
                        .map(error ->
                                error.getDefaultMessage()
                        )
                        .orElse(
                                "Dữ liệu không hợp lệ"
                        );

        return buildErrorResponse(
                HttpStatus.BAD_REQUEST,
                message
        );
    }
    
    @ExceptionHandler(
        IllegalArgumentException.class
        )
        public ResponseEntity<ApiErrorDTO>
        handleIllegalArgument(
                IllegalArgumentException exception
        ) {
        return buildErrorResponse(
                HttpStatus.BAD_REQUEST,
                exception.getMessage()
        );
        }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorDTO>
    handleUnexpected(
            Exception exception
    ) {
        exception.printStackTrace();

        return buildErrorResponse(
                HttpStatus.INTERNAL_SERVER_ERROR,
                exception.getMessage() == null
                        ? "Lỗi hệ thống"
                        : exception.getMessage()
        );
    }

    private ResponseEntity<ApiErrorDTO>
    buildErrorResponse(
            HttpStatus status,
            String message
    ) {
        ApiErrorDTO errorDTO =
                new ApiErrorDTO(
                        status.value(),
                        status.getReasonPhrase(),
                        message,
                        LocalDateTime.now()
                );

        return ResponseEntity
                .status(status)
                .body(errorDTO);
    }
}