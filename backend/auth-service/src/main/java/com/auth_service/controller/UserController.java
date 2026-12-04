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
import com.auth_service.dto.RefundAccountResponse;
import com.auth_service.dto.UpdateProfileRequestDTO;
import com.auth_service.dto.UpdateRefundAccountRequest;
import com.auth_service.dto.UpdateUserInfoRequestDTO;
import com.auth_service.dto.UserInfoResponseDTO;
import com.auth_service.dto.UserResponseDTO;
import com.auth_service.security.userdetails.CustomUserDetails;
import com.auth_service.service.UserService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    // Service xử lý thông tin và nghiệp vụ tài khoản.
    private final UserService userService;

    // =========================================================
    // DANH SÁCH NGƯỜI DÙNG
    // =========================================================

    /**
     * Lấy danh sách người dùng.
     * Giữ nguyên hợp đồng API hiện tại.
     */
    @GetMapping
    public List<UserResponseDTO> getAll() {

        return userService.getAllUsers();
    }

    // =========================================================
    // HỒ SƠ CÁ NHÂN
    // =========================================================

    /**
     * Lấy thông tin hồ sơ của người dùng đang đăng nhập.
     * Email được lấy từ SecurityContext.
     */
    @GetMapping("/profile")
    public ResponseEntity<?> getProfile(
            @AuthenticationPrincipal UserDetails userDetails) {

        try {

            if (userDetails == null) {
                return ResponseEntity.status(401)
                        .body(Map.of(
                                "error",
                                "Chưa đăng nhập"));
            }

            ProfileResponseDTO response = userService.getProfile(
                    userDetails.getUsername());

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            e.getMessage()));
        }
    }

    /**
     * Cập nhật thông tin hồ sơ cá nhân.
     */
    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestBody UpdateProfileRequestDTO request) {

        try {

            if (userDetails == null) {
                return ResponseEntity.status(401)
                        .body(Map.of(
                                "error",
                                "Chưa đăng nhập"));
            }

            ProfileResponseDTO response = userService.updateProfile(
                    userDetails.getUsername(),
                    request);

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            e.getMessage()));
        }
    }

    // =========================================================
    // ẢNH ĐẠI DIỆN VÀ ẢNH BÌA
    // =========================================================

    /**
     * Cập nhật ảnh đại diện của người dùng đang đăng nhập.
     */
    @PostMapping("/profile/avatar")
    public ResponseEntity<?> uploadAvatar(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam("avatar") MultipartFile file) {

        try {

            if (userDetails == null) {
                return ResponseEntity.status(401)
                        .body(Map.of(
                                "error",
                                "Chưa đăng nhập"));
            }

            ProfileResponseDTO response = userService.uploadAvatar(
                    userDetails.getUsername(),
                    file);

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            e.getMessage()));
        }
    }

    /**
     * Cập nhật ảnh bìa của người dùng đang đăng nhập.
     */
    @PostMapping("/profile/cover")
    public ResponseEntity<?> uploadCover(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam("cover") MultipartFile file) {

        try {

            if (userDetails == null) {
                return ResponseEntity.status(401)
                        .body(Map.of(
                                "error",
                                "Chưa đăng nhập"));
            }

            ProfileResponseDTO response = userService.uploadCover(
                    userDetails.getUsername(),
                    file);

            return ResponseEntity.ok(response);

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            e.getMessage()));
        }
    }

    // =========================================================
    // TÀI KHOẢN NHẬN HOÀN TIỀN
    // =========================================================

    /**
     * Cập nhật tài khoản nhận hoàn tiền.
     *
     * Tận dụng authId đã được JWT Filter xác thực,
     * tránh truy vấn toàn bộ profile chỉ để lấy ID.
     */
    @PutMapping("/refund-account")
    public ResponseEntity<?> updateRefundAccount(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody UpdateRefundAccountRequest request) {

        try {

            if (userDetails == null) {
                return ResponseEntity.status(401)
                        .body(Map.of(
                                "error",
                                "Chưa đăng nhập"));
            }

            Long authId;

            // Tận dụng tài khoản đã được tải trong SecurityContext.
            if (userDetails instanceof CustomUserDetails customUser) {

                authId = customUser.getUser().getAuthId();

            } else {

                // Giữ tương thích với các loại principal khác.
                ProfileResponseDTO profile = userService.getProfile(
                        userDetails.getUsername());

                authId = profile.getAuthId();
            }

            // Giữ nguyên nghiệp vụ cập nhật tài khoản hoàn tiền.
            userService.updateRefundAccount(
                    authId,
                    request);

            return ResponseEntity.ok(
                    Map.of(
                            "message",
                            "Cập nhật tài khoản nhận hoàn tiền thành công"));

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            e.getMessage()));
        }
    }

    /**
     * API nội bộ lấy thông tin tài khoản nhận hoàn tiền.
     */
    @GetMapping("/internal/{authId}/refund-account")
    public ResponseEntity<RefundAccountResponse> getRefundAccount(
            @PathVariable Long authId) {

        return ResponseEntity.ok(
                userService.getRefundAccount(authId));
    }

    // =========================================================
    // THÔNG TIN NGƯỜI DÙNG NỘI BỘ
    // =========================================================

    /**
     * Lấy thông tin người dùng theo authId.
     * Phục vụ các microservices trong hệ thống.
     */
    @GetMapping("/internal/{authId}")
    public ResponseEntity<UserInfoResponseDTO> getUserInfoById(
            @PathVariable Long authId) {

        return ResponseEntity.ok(
                userService.getUserInfoById(authId));
    }

    /**
     * Cập nhật thông tin người dùng theo authId.
     */
    @PutMapping("/internal/{authId}")
    public ResponseEntity<?> updateUserInfoById(
            @PathVariable Long authId,
            @RequestBody UpdateUserInfoRequestDTO request) {

        try {

            return ResponseEntity.ok(
                    userService.updateUserInfoById(
                            authId,
                            request));

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            e.getMessage()));
        }
    }

    /**
     * Cập nhật trạng thái tài khoản thông qua API nội bộ.
     */
    @PutMapping("/internal/{authId}/status")
    public ResponseEntity<?> updateUserStatus(
            @PathVariable Long authId,
            @RequestParam("status") String status) {

        try {

            return ResponseEntity.ok(
                    userService.updateUserStatus(
                            authId,
                            status));

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            e.getMessage()));
        }
    }

    // =========================================================
    // QUẢN LÝ HÌNH ẢNH NỘI BỘ
    // =========================================================

    /**
     * Cập nhật ảnh đại diện người dùng thông qua API nội bộ.
     */
    @PostMapping("/internal/{authId}/avatar")
    public ResponseEntity<?> uploadInternalUserAvatar(
            @PathVariable Long authId,
            @RequestParam("avatar") MultipartFile file) {

        try {

            return ResponseEntity.ok(
                    userService.uploadInternalUserAvatar(
                            authId,
                            file));

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            e.getMessage()));
        }
    }

    /**
     * Cập nhật ảnh bìa người dùng thông qua API nội bộ.
     */
    @PostMapping("/internal/{authId}/cover")
    public ResponseEntity<?> uploadInternalUserCover(
            @PathVariable Long authId,
            @RequestParam("cover") MultipartFile file) {

        try {

            return ResponseEntity.ok(
                    userService.uploadInternalUserCover(
                            authId,
                            file));

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            e.getMessage()));
        }
    }

    // =========================================================
    // QUẢN LÝ MẬT KHẨU
    // =========================================================

    /**
     * Thay đổi mật khẩu người dùng thông qua API nội bộ.
     */
    @PutMapping("/internal/{authId}/password")
    public ResponseEntity<?> changeInternalUserPassword(
            @PathVariable Long authId,
            @RequestBody ChangePasswordRequestDTO request) {

        try {

            userService.changeInternalUserPassword(
                    authId,
                    request);

            return ResponseEntity.ok(
                    Map.of(
                            "message",
                            "Đổi mật khẩu thành công"));

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "error",
                            e.getMessage()));
        }
    }

    /**
     * Thay đổi mật khẩu của tài khoản đang đăng nhập.
     * Giữ nguyên cơ chế xác thực và kiểm tra mật khẩu.
     */
    @PutMapping("/me/password")
    public ResponseEntity<?> changeMyPassword(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody ChangePasswordRequestDTO request) {

        if (userDetails == null) {

            return ResponseEntity.status(401)
                    .body(Map.of(
                            "message",
                            "Vui lòng đăng nhập."));
        }

        try {

            userService.changeMyPassword(
                    userDetails.getUsername(),
                    request);

            return ResponseEntity.ok(
                    Map.of(
                            "message",
                            "Đổi mật khẩu thành công."));

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of(
                            "message",
                            e.getMessage()));
        }
    }
}
