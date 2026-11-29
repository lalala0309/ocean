package com.payment_service.controller;

import com.common_security.jwt.JwtUser;
import com.payment_service.service.PlatformFeeService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Map;

/**
 * Admin xem và đổi tỷ lệ phí sàn.
 * Chỉ ADMIN mới gọi được (người khác nhận 403).
 */
@RestController
@RequestMapping("/api/payments/admin/platform-fee")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminPlatformFeeController {

    private final PlatformFeeService platformFeeService;

    // Xem tỷ lệ đang áp dụng. Ví dụ: {"rate":0.10,"percent":10}
    @GetMapping
    public ResponseEntity<Map<String, Object>> getRate() {

        return ResponseEntity.ok(toBody(platformFeeService.getCurrentRate()));
    }

    // Đổi tỷ lệ. Body: {"percent": 12}  (12 nghĩa là 12%)
    @PutMapping
    public ResponseEntity<Map<String, Object>> updateRate(
            @RequestBody Map<String, BigDecimal> body,
            Authentication authentication) {

        BigDecimal percent = body.get("percent");

        if (percent == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Thiếu giá trị percent."
            );
        }

        // Quy đổi % sang tỷ lệ: 12 -> 0.12
        BigDecimal rate = percent.movePointLeft(2);

        BigDecimal saved = platformFeeService.updateRate(
                rate,
                currentAuthId(authentication)
        );

        return ResponseEntity.ok(toBody(saved));
    }

    private Map<String, Object> toBody(BigDecimal rate) {

        // Dùng toPlainString để 10 không bị hiển thị thành 1E+1.
        BigDecimal percent = new BigDecimal(
                rate.movePointRight(2)
                        .stripTrailingZeros()
                        .toPlainString()
        );

        return Map.of(
                "rate", rate,
                "percent", percent
        );
    }

    private Long currentAuthId(Authentication authentication) {

        if (authentication == null
                || !(authentication.getPrincipal() instanceof JwtUser u)) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Không xác định được người dùng đăng nhập."
            );
        }

        return u.authId();
    }
}