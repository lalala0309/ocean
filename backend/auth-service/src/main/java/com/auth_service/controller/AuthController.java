package com.auth_service.controller;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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
}
