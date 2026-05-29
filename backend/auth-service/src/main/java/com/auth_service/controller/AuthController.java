package com.auth_service.controller;

<<<<<<< HEAD
import java.util.Map;

=======
>>>>>>> 84c002dbc5b23b1bc90dd15e75ec220b3d9bdea7
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

<<<<<<< HEAD
import com.auth_service.dto.GoogleLoginRequestDTO;
import com.auth_service.dto.GoogleLoginResponseDTO;
import com.auth_service.service.GoogleAuthService;
=======
import com.auth_service.dto.RegisterRequestDTO;
import com.auth_service.service.AuthService;
import com.auth_service.dto.LoginUserRequestDTO;
import com.auth_service.dto.LoginUserResponseDTO;
>>>>>>> 84c002dbc5b23b1bc90dd15e75ec220b3d9bdea7

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@CrossOrigin("*")
public class AuthController {

<<<<<<< HEAD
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
=======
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
>>>>>>> 84c002dbc5b23b1bc90dd15e75ec220b3d9bdea7
