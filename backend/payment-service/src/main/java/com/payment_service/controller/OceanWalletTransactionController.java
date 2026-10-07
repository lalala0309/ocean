package com.payment_service.controller;

import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.common_security.jwt.JwtUser;
import com.payment_service.dto.OceanWalletTransactionDTO;
import com.payment_service.service.OceanWalletTransactionService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/wallet/transactions")
@RequiredArgsConstructor
public class OceanWalletTransactionController {

    private final OceanWalletTransactionService transactionService;

    /*
     * =========================================================
     * DANH SÁCH GIAO DỊCH
     * =========================================================
     *
     * GET
     * /api/wallet/transactions?page=0&size=20
     */
    @GetMapping
    public ResponseEntity<Page<OceanWalletTransactionDTO>>
    getMyTransactions(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {

        JwtUser currentUser =
                getCurrentUser(
                        authentication
                );

        return ResponseEntity.ok(
                transactionService
                        .getMyTransactions(
                                currentUser.authId(),
                                page,
                                size
                        )
        );
    }

    /*
     * =========================================================
     * CHI TIẾT GIAO DỊCH
     * =========================================================
     *
     * GET
     * /api/wallet/transactions/{transactionId}
     */
    @GetMapping("/{transactionId}")
    public ResponseEntity<OceanWalletTransactionDTO>
    getMyTransactionDetail(
            Authentication authentication,
            @PathVariable Long transactionId
    ) {

        JwtUser currentUser =
                getCurrentUser(
                        authentication
                );

        return ResponseEntity.ok(
                transactionService
                        .getMyTransactionDetail(
                                currentUser.authId(),
                                transactionId
                        )
        );
    }

    /*
     * =========================================================
     * LẤY USER HIỆN TẠI TỪ JWT
     * =========================================================
     */
    private JwtUser getCurrentUser(
            Authentication authentication
    ) {

        if (
                authentication == null
                        || !authentication.isAuthenticated()
                        || !(authentication.getPrincipal()
                        instanceof JwtUser jwtUser)
        ) {

            throw new IllegalArgumentException(
                    "Không xác định được người dùng đăng nhập"
            );
        }

        return jwtUser;
    }
}