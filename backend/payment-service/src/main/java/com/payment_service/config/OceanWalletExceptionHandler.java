package com.payment_service.config;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.payment_service.controller.OceanWalletActivationController;
import com.payment_service.controller.OceanWalletBankController;
import com.payment_service.controller.OceanWalletController;
import com.payment_service.controller.OceanWalletPinResetController;
import com.payment_service.controller.OceanWalletTopUpController;
import com.payment_service.controller.OceanWalletTransactionController;
import com.payment_service.controller.OceanWalletWithdrawController;

/*
 * =========================================================
 * XỬ LÝ LỖI CHO CÁC API VÍ OCEANPAY
 * =========================================================
 *
 * Chỉ áp dụng cho các controller ví của người dùng,
 * KHÔNG áp dụng cho API nội bộ (booking -> payment)
 * và các webhook.
 *
 * Trả JSON: { "message": "..." } để frontend hiện đúng
 * nội dung lỗi (sai PIN, số tiền không hợp lệ...).
 * =========================================================
 */
@RestControllerAdvice(
        assignableTypes = {
                OceanWalletController.class,
                OceanWalletActivationController.class,
                OceanWalletPinResetController.class,
                OceanWalletBankController.class,
                OceanWalletTopUpController.class,
                OceanWalletWithdrawController.class,
                OceanWalletTransactionController.class
        }
)
public class OceanWalletExceptionHandler {

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>>
    handleIllegalArgument(
            IllegalArgumentException exception
    ) {
        return build(
                HttpStatus.BAD_REQUEST,
                exception.getMessage()
        );
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, String>>
    handleIllegalState(
            IllegalStateException exception
    ) {
        return build(
                HttpStatus.CONFLICT,
                exception.getMessage()
        );
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>>
    handleValidation(
            MethodArgumentNotValidException exception
    ) {
        String message =
                exception
                        .getBindingResult()
                        .getFieldErrors()
                        .stream()
                        .findFirst()
                        .map(
                                error ->
                                        error.getDefaultMessage()
                        )
                        .orElse(
                                "Dữ liệu không hợp lệ"
                        );

        return build(
                HttpStatus.BAD_REQUEST,
                message
        );
    }

    private ResponseEntity<Map<String, String>> build(
            HttpStatus status,
            String message
    ) {
        return ResponseEntity
                .status(status)
                .body(
                        Map.of(
                                "message",
                                message == null
                                        ? "Đã xảy ra lỗi"
                                        : message
                        )
                );
    }
}