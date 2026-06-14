package com.auth_service.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.auth_service.dto.ForgotPasswordResetRequestDTO;
import com.auth_service.dto.ForgotPasswordSendOtpRequestDTO;
import com.auth_service.dto.ForgotPasswordVerifyOtpRequestDTO;
import com.auth_service.service.ForgotPasswordService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth/forgot-password")
@RequiredArgsConstructor
public class ForgotPasswordController {

    private final ForgotPasswordService forgotPasswordService;

    @PostMapping("/send-otp")
    public ResponseEntity<?> sendOtp(
            @RequestBody ForgotPasswordSendOtpRequestDTO request) {
        try {
            String message = forgotPasswordService.sendOtp(request);

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", message
            ));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        }
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(
            @RequestBody ForgotPasswordVerifyOtpRequestDTO request) {
        try {
            String resetToken = forgotPasswordService.verifyOtp(request);

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", "Xác thực OTP thành công",
                    "resetToken", resetToken
            ));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        }
    }

    @PostMapping("/reset")
    public ResponseEntity<?> resetPassword(
            @RequestBody ForgotPasswordResetRequestDTO request) {
        try {
            String message = forgotPasswordService.resetPassword(request);

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "message", message
            ));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "success", false,
                    "message", e.getMessage()
            ));
        }
    }
}