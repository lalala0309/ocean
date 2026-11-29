package com.auth_service.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.auth_service.dto.ChangePasswordRequestDTO;
import com.auth_service.dto.ProfileResponseDTO;
import com.auth_service.dto.UpdateProfileRequestDTO;
import com.auth_service.dto.UpdateUserInfoRequestDTO;
import com.auth_service.dto.UserInfoResponseDTO;
import com.auth_service.dto.UserResponseDTO;
import com.auth_service.service.UserService;
import com.auth_service.dto.UpdateRefundAccountRequest;
import com.auth_service.dto.RefundAccountResponse;

import jakarta.validation.Valid;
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

    @PostMapping("/profile/avatar")
    public ResponseEntity<?> uploadAvatar(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam("avatar") MultipartFile file) {
        try {
            if (userDetails == null) {
                return ResponseEntity.status(401)
                        .body(Map.of("error", "Chưa đăng nhập"));
            }

            ProfileResponseDTO response = userService.uploadAvatar(
                    userDetails.getUsername(),
                    file);

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/profile/cover")
    public ResponseEntity<?> uploadCover(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam("cover") MultipartFile file) {
        try {
            if (userDetails == null) {
                return ResponseEntity.status(401)
                        .body(Map.of("error", "Chưa đăng nhập"));
            }

            ProfileResponseDTO response = userService.uploadCover(
                    userDetails.getUsername(),
                    file);

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/refund-account")
    public ResponseEntity<?> updateRefundAccount(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody UpdateRefundAccountRequest request) {

        try {
            if (userDetails == null) {
                return ResponseEntity.status(401)
                        .body(Map.of("error", "Chưa đăng nhập"));
            }

            ProfileResponseDTO profile =
                    userService.getProfile(userDetails.getUsername());

            userService.updateRefundAccount(
                    profile.getAuthId(),
                    request);

            return ResponseEntity.ok(
                    Map.of(
                            "message",
                            "Cập nhật tài khoản nhận hoàn tiền thành công"));

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/internal/{authId}")
    public ResponseEntity<UserInfoResponseDTO> getUserInfoById(
            @PathVariable Long authId) {
        return ResponseEntity.ok(userService.getUserInfoById(authId));
    }

    @GetMapping("/internal/{authId}/refund-account")
    public ResponseEntity<RefundAccountResponse> getRefundAccount(
            @PathVariable Long authId) {

        return ResponseEntity.ok(
                userService.getRefundAccount(authId));
    }

    @PutMapping("/internal/{authId}")
    public ResponseEntity<?> updateUserInfoById(
            @PathVariable Long authId,
            @RequestBody UpdateUserInfoRequestDTO request) {
        try {
            return ResponseEntity.ok(
                    userService.updateUserInfoById(authId, request));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/internal/{authId}/avatar")
    public ResponseEntity<?> uploadInternalUserAvatar(
            @PathVariable Long authId,
            @RequestParam("avatar") MultipartFile file) {
        try {
            return ResponseEntity.ok(
                    userService.uploadInternalUserAvatar(authId, file));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/internal/{authId}/status")
    public ResponseEntity<?> updateUserStatus(
            @PathVariable Long authId,
            @RequestParam("status") String status) {
        try {
            return ResponseEntity.ok(
                    userService.updateUserStatus(authId, status));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/internal/{authId}/cover")
    public ResponseEntity<?> uploadInternalUserCover(
            @PathVariable Long authId,
            @RequestParam("cover") MultipartFile file) {
        try {
            return ResponseEntity.ok(
                    userService.uploadInternalUserCover(authId, file));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        }
    }

    // đổi mk
    @PutMapping("/internal/{authId}/password")
    public ResponseEntity<?> changeInternalUserPassword(
            @PathVariable Long authId,
            @RequestBody ChangePasswordRequestDTO request) {
        try {
            userService.changeInternalUserPassword(authId, request);

            return ResponseEntity.ok(
                    Map.of("message", "Đổi mật khẩu thành công"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        }
    }


    @PutMapping("/me/password")
    public ResponseEntity<?> changeMyPassword(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody ChangePasswordRequestDTO request) {

        if (userDetails == null) {
            return ResponseEntity.status(401)
                    .body(Map.of("message", "Vui lòng đăng nhập."));
        }

        try {
            userService.changeMyPassword(
                    userDetails.getUsername(),
                    request
            );

            return ResponseEntity.ok(
                    Map.of("message", "Đổi mật khẩu thành công.")
            );

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

}
