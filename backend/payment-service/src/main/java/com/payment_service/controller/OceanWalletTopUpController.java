package com.payment_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.common_security.jwt.JwtUser;
import com.payment_service.dto.OceanWalletTopUpRequestDTO;
import com.payment_service.dto.OceanWalletTopUpResponseDTO;
import com.payment_service.service.OceanWalletTopUpService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping(
        "/api/wallet/top-up"
)
@RequiredArgsConstructor
public class OceanWalletTopUpController {

    private final OceanWalletTopUpService
            topUpService;

    /*
     * =========================================================
     * TẠO YÊU CẦU NẠP TIỀN
     * =========================================================
     *
     * POST
     * /api/wallet/top-up
     */
    @PostMapping
    public ResponseEntity<
            OceanWalletTopUpResponseDTO
    > createTopUp(
            Authentication authentication,

            @Valid
            @RequestBody
            OceanWalletTopUpRequestDTO request
    ) {

        JwtUser currentUser =
                getCurrentUser(
                        authentication
                );

        OceanWalletTopUpResponseDTO response =
                topUpService
                        .createTopUp(
                                currentUser.authId(),
                                request
                        );

        return ResponseEntity.ok(
                response
        );
    }

    /*
     * =========================================================
     * LẤY PHIÊN NẠP TIỀN ĐANG CHỜ
     * =========================================================
     *
     * GET
     * /api/wallet/top-up/pending
     *
     * Có PENDING:
     *
     * 200 + transaction.
     *
     * Không có:
     *
     * 204 No Content.
     */
    @GetMapping(
            "/pending"
    )
    public ResponseEntity<
            OceanWalletTopUpResponseDTO
    > getPendingTopUp(
            Authentication authentication
    ) {

        JwtUser currentUser =
                getCurrentUser(
                        authentication
                );

        OceanWalletTopUpResponseDTO response =
                topUpService
                        .getPendingTopUp(
                                currentUser.authId()
                        );

        if (
                response == null
        ) {
            return ResponseEntity
                    .noContent()
                    .build();
        }

        return ResponseEntity.ok(
                response
        );
    }

    /*
     * =========================================================
     * KIỂM TRA TRẠNG THÁI NẠP TIỀN
     * =========================================================
     *
     * GET
     * /api/wallet/top-up/{transactionId}
     */
    @GetMapping(
            "/{transactionId}"
    )
    public ResponseEntity<
            OceanWalletTopUpResponseDTO
    > getTopUpStatus(
            Authentication authentication,

            @PathVariable
            Long transactionId
    ) {

        JwtUser currentUser =
                getCurrentUser(
                        authentication
                );

        OceanWalletTopUpResponseDTO response =
                topUpService
                        .getTopUpStatus(
                                currentUser.authId(),
                                transactionId
                        );

        return ResponseEntity.ok(
                response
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