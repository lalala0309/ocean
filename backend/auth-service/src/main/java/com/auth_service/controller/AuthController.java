package com.auth_service.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.auth_service.dto.CreateEmployeeRequestDTO;
import com.auth_service.dto.CreateProviderOwnerRequestDTO;
import com.auth_service.dto.GoogleLoginRequestDTO;
import com.auth_service.dto.LoginUserRequestDTO;
import com.auth_service.dto.LoginUserResponseDTO;
import com.auth_service.dto.RegisterRequestDTO;
import com.auth_service.dto.UpdateAccountStatusRequestDTO;
import com.auth_service.service.AuthService;
import com.auth_service.service.GoogleAuthService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    // Service xử lý xác thực và quản lý tài khoản.
    private final AuthService authService;
    private final GoogleAuthService googleAuthService;

    /**
     * Đăng ký tài khoản mới.
     */
    @PostMapping("/register")
    public ResponseEntity<?> register(
            @RequestBody RegisterRequestDTO request) {
        return ResponseEntity.ok(
                authService.register(request));
    }

    /**
     * Đăng nhập bằng email và mật khẩu.
     * Không ghi log trực tiếp trên mỗi request.
     */
    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody LoginUserRequestDTO request) {
        try {
            LoginUserResponseDTO response = authService.login(request);

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    /**
     * Đăng nhập bằng tài khoản Google.
     * Giữ nguyên hợp đồng request và response hiện tại.
     */
    @PostMapping("/google")
    public ResponseEntity<?> loginWithGoogle(
            @RequestBody GoogleLoginRequestDTO request) {
        try {
            LoginUserResponseDTO response = googleAuthService.loginWithGoogle(request);

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * Tạo tài khoản chủ sở hữu nhà cung cấp.
     */
    @PostMapping("/internal/provider-owner")
    public ResponseEntity<?> createProviderOwner(
            @RequestBody CreateProviderOwnerRequestDTO request) {
        try {
            return ResponseEntity.ok(
                    authService.createProviderOwner(request));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(e.getMessage());
        }
    }

    /**
     * Tạo tài khoản nhân viên.
     */
    @PostMapping("/internal/employee")
    public ResponseEntity<?> createEmployee(
            @RequestBody CreateEmployeeRequestDTO request) {
        try {
            return ResponseEntity.ok(
                    authService.createEmployee(request));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message",
                            e.getMessage()));
        }
    }

    /**
     * Kiểm tra email đã tồn tại.
     */
    @GetMapping("/internal/check-email")
    public ResponseEntity<Boolean> checkEmail(
            @RequestParam String email) {
        return ResponseEntity.ok(
                authService.existsByEmail(email));
    }

    /**
     * Kiểm tra số điện thoại đã tồn tại.
     */
    @GetMapping("/internal/check-phone")
    public ResponseEntity<Boolean> checkPhone(
            @RequestParam String phone) {
        return ResponseEntity.ok(
                authService.existsByPhone(phone));
    }

    /**
     * Cập nhật trạng thái tài khoản.
     * Toàn bộ điều kiện nghiệp vụ được xử lý tại AuthService.
     */
    @PutMapping("/admin/users/{authId}/status")
    public ResponseEntity<?> updateAccountStatus(
            @PathVariable Long authId,
            @RequestBody UpdateAccountStatusRequestDTO request) {
        try {
            authService.updateAccountStatus(authId, request);

            return ResponseEntity.ok(
                    Map.of(
                            "message",
                            "Cập nhật trạng thái tài khoản thành công"));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }
}
