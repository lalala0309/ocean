package com.auth_service.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PathVariable;

import com.auth_service.dto.ProfileResponseDTO;
import com.auth_service.dto.UpdateProfileRequestDTO;
import com.auth_service.dto.UserResponseDTO;
import com.auth_service.service.UserService;
import com.auth_service.dto.UserInfoResponseDTO;
import com.auth_service.dto.UpdateUserInfoRequestDTO;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping
    public List<UserResponseDTO> getAll() {
        return userService.getAllUsers();
    }

    /*
     * GET /api/users/profile
     * Authorization: Bearer eyJ...
     *
     * Trả về thông tin đầy đủ của user đang đăng nhập
     * Email lấy tự động từ JWT, không cần truyền lên
     */
    @GetMapping("/profile")
    public ResponseEntity<?> getProfile(@AuthenticationPrincipal UserDetails userDetails) {
        try {
            // tránh NPE khi gọi không có token
            if (userDetails == null) {
                return ResponseEntity.status(401)
                        .body(Map.of("error", "Chưa đăng nhập"));
            }
            ProfileResponseDTO response = userService.getProfile(userDetails.getUsername());
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestBody UpdateProfileRequestDTO request) {
        try {
            if (userDetails == null) {
                return ResponseEntity.status(401).body(Map.of("error", "Chưa đăng nhập"));
            }
            ProfileResponseDTO response = userService.updateProfile(userDetails.getUsername(), request);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/internal/{authId}")
    public ResponseEntity<UserInfoResponseDTO> getUserInfoById(
            @PathVariable Long authId
    ) {
        return ResponseEntity.ok(userService.getUserInfoById(authId));
    }

    @PutMapping("/internal/{authId}")
    public ResponseEntity<?> updateUserInfoById(
            @PathVariable Long authId,
            @RequestBody UpdateUserInfoRequestDTO request
    ) {
        try {
            return ResponseEntity.ok(
                    userService.updateUserInfoById(authId, request)
            );
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        }
    }

}
