package com.auth_service.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

<<<<<<< HEAD
import com.auth_service.dto.ProfileResponseDTO;
import com.auth_service.dto.UpdateProfileRequestDTO;
=======
>>>>>>> 30411b3169e6f43a5f1e34b59e431d7ce05f22a1
import com.auth_service.dto.UserResponseDTO;
import com.auth_service.service.UserService;

import lombok.RequiredArgsConstructor;
<<<<<<< HEAD
;
=======
import java.util.List;
>>>>>>> 30411b3169e6f43a5f1e34b59e431d7ce05f22a1

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@CrossOrigin("*")
public class UserController {

    private final UserService userService;

    @GetMapping
    public List<UserResponseDTO> getAll() {
        return userService.getAllUsers();
    }
<<<<<<< HEAD
     /*
     * GET /api/users/profile
     * Authorization: Bearer eyJ...
     *
     * Trả về thông tin đầy đủ của user đang đăng nhập
     * Email lấy tự động từ JWT, không cần truyền lên
     */
    @GetMapping("/profile")
public ResponseEntity<?> getProfile(
        @AuthenticationPrincipal UserDetails userDetails) {
    try {
        // ← THÊM: tránh NPE khi gọi không có token
        if (userDetails == null) {
            return ResponseEntity.status(401)
                    .body(Map.of("error", "Chưa đăng nhập"));
        }
        ProfileResponseDTO response = userService
                .getProfile(userDetails.getUsername());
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
        // ← THÊM: tránh NPE
        if (userDetails == null) {
            return ResponseEntity.status(401)
                    .body(Map.of("error", "Chưa đăng nhập"));
        }
        ProfileResponseDTO response = userService
                .updateProfile(userDetails.getUsername(), request);
        return ResponseEntity.ok(response);
    } catch (RuntimeException e) {
        return ResponseEntity.badRequest()
                .body(Map.of("error", e.getMessage()));
    }
}
}
=======
}
>>>>>>> 30411b3169e6f43a5f1e34b59e431d7ce05f22a1
