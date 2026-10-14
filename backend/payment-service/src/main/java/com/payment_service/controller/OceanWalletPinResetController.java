package com.payment_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.common_security.jwt.JwtUser;
import com.payment_service.dto.OceanWalletPinResetConfirmRequestDTO;
import com.payment_service.dto.OceanWalletPinResetResponseDTO;
import com.payment_service.dto.OceanWalletPinResetSendOtpResponseDTO;
import com.payment_service.service.OceanWalletPinResetService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/wallet/pin/reset")
@RequiredArgsConstructor
public class OceanWalletPinResetController {

    private final OceanWalletPinResetService
            pinResetService;

    /*
     * =========================================================
     * GỬI OTP RESET PIN
     * =========================================================
     *
     * POST
     * /api/wallet/pin/reset/send-otp
     */
    @PostMapping("/send-otp")
    public ResponseEntity<
            OceanWalletPinResetSendOtpResponseDTO
    > sendOtp(
            Authentication authentication
    ) {

        JwtUser currentUser =
                getCurrentUser(
                        authentication
                );

        /*
         * Lấy email trực tiếp từ JWT User.
         *
         * Không dùng authentication.getName()
         * vì với cấu hình hiện tại nó có thể trả
         * chuỗi biểu diễn toàn bộ JwtUser.
         */
        String email =
                currentUser.email();

        return ResponseEntity.ok(
                pinResetService
                        .sendOtp(
                                currentUser.authId(),
                                email
                        )
        );
    }

    /*
     * =========================================================
     * XÁC NHẬN OTP + ĐẶT PIN MỚI
     * =========================================================
     *
     * POST
     * /api/wallet/pin/reset/confirm
     */
    @PostMapping("/confirm")
    public ResponseEntity<
            OceanWalletPinResetResponseDTO
    > confirmReset(

            Authentication authentication,

            @Valid
            @RequestBody
            OceanWalletPinResetConfirmRequestDTO request
    ) {

        JwtUser currentUser =
                getCurrentUser(
                        authentication
                );

        return ResponseEntity.ok(
                pinResetService
                        .confirmReset(
                                currentUser.authId(),
                                request
                        )
        );
    }

    /*
     * =========================================================
     * CURRENT USER
     * =========================================================
     */
    private JwtUser getCurrentUser(
            Authentication authentication
    ) {

        if (
                authentication == null
                        || !authentication
                                .isAuthenticated()
                        || !(
                                authentication
                                        .getPrincipal()
                                        instanceof JwtUser jwtUser
                        )
        ) {
            throw new IllegalArgumentException(
                    "Không xác định được người dùng đăng nhập"
            );
        }

        return jwtUser;
    }
}