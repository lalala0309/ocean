package com.auth_service.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.auth_service.dto.GoogleLoginRequestDTO;
import com.auth_service.dto.GoogleLoginResponseDTO;
import com.auth_service.service.GoogleAuthService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@CrossOrigin("*")
public class AuthController {
    // PostMapping("/register")

    // public ResponseEntity<?> register(@RequestBody RegisterRequestDTO request) {
    // // gọi service để xử lý đăng ký
    // // ví dụ gọi authService.register(request);
    // }
    private final GoogleAuthService googleAuthService;

    @PostMapping("/google")
    public ResponseEntity<?> loginWithGoogle(@RequestBody GoogleLoginRequestDTO request) {
        try {
            // ← ĐỔI nhận GoogleLoginResponseDTO thay vì String
            GoogleLoginResponseDTO response = googleAuthService.loginWithGoogle(request);
            return ResponseEntity.ok(response);
            // Response trả về:
            // {
            //   "accessToken": "eyJ...",
            //   "tokenType": "Bearer",
            //   "roleId": 5,
            //   "roleName": "CUSTOMER",
            //   "roleDisplay": "Khách hàng"
            // }

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", e.getMessage()
            ));
        }
    }
}
