package com.auth_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.auth_service.dto.RegisterRequestDTO;
import com.auth_service.service.AuthService;
import com.auth_service.dto.LoginUserRequestDTO;
import com.auth_service.dto.LoginUserResponseDTO;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@CrossOrigin("*")
public class AuthController {

    /*
     * Inject AuthService để xử lý logic đăng ký
     */
    private final AuthService authService;

    /*
     * API đăng ký tài khoản
     * POST /api/auth/register
     */
    @PostMapping("/register")
    public ResponseEntity<?> register(
            @RequestBody RegisterRequestDTO request) {

        /*
         * Gọi service xử lý đăng ký
         */
        String result = authService.register(request);

        /*
         * Trả kết quả về frontend
         */
        return ResponseEntity.ok(result);
    }

    /**
     * API đăng nhập tài khoản
    */
    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody LoginUserRequestDTO request) {

        LoginUserResponseDTO response =
                authService.login(request);

        return ResponseEntity.ok(response);
    }
}