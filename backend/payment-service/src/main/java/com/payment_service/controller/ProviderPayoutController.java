package com.payment_service.controller;

import com.common_security.jwt.JwtUser;
import com.payment_service.dto.ProviderPayoutResponseDTO;
import com.payment_service.service.ProviderPayoutQueryService;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Map;

@RestController
@RequestMapping("/api/payments/provider-payouts")
@RequiredArgsConstructor
public class ProviderPayoutController {

    private final ProviderPayoutQueryService queryService;

    // Danh sách khoản thu nhập của provider đang đăng nhập.
    // from/to (tùy chọn) có dạng 2026-11-01T00:00:00, khoảng lọc là [from, to).
    @GetMapping("/me")
    public ResponseEntity<Page<ProviderPayoutResponseDTO>> getMyPayouts(
            Authentication authentication,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime from,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                queryService.getMyPayouts(
                        currentAuthId(authentication),
                        from, to, page, size));
    }

    // Tổng thu nhập đã nhận trong khoảng thời gian.
    @GetMapping("/me/summary")
    public ResponseEntity<Map<String, Object>> getMySummary(
            Authentication authentication,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime from,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime to) {

        return ResponseEntity.ok(
                queryService.getMySummary(
                        currentAuthId(authentication),
                        from, to));
    }

    // Lấy authId của người đang đăng nhập từ JWT.
    private Long currentAuthId(Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()
                || !(authentication.getPrincipal() instanceof JwtUser u)) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Không xác định được người dùng đăng nhập.");
        }

        return u.authId();
    }
}