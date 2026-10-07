package com.payment_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.common_security.jwt.JwtUser;
import com.payment_service.dto.OceanWalletResponseDTO;
import com.payment_service.service.OceanWalletService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/wallet")
@RequiredArgsConstructor
public class OceanWalletController {

    private final OceanWalletService oceanWalletService;

    @GetMapping("/me")
    public ResponseEntity<OceanWalletResponseDTO> getMyWallet(
            Authentication authentication
    ) {

        JwtUser currentUser = getCurrentUser(authentication);

        return ResponseEntity.ok(
                oceanWalletService.getWallet(
                        currentUser.authId()
                )
        );
    }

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