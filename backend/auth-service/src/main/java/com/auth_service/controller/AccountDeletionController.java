
package com.auth_service.controller;

import com.auth_service.dto.deletion.DeleteAccountRequest;
import com.auth_service.dto.deletion.DeletionEligibilityResponse;
import com.auth_service.service.AccountDeletionService;
import com.auth_service.security.userdetails.CustomUserDetails;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth/me")
@RequiredArgsConstructor
public class AccountDeletionController {

    private final AccountDeletionService accountDeletionService;

    /*
     * =====================================================
     * KIỂM TRA ĐIỀU KIỆN XÓA TÀI KHOẢN
     * =====================================================
     *
     * GET /api/auth/me/deletion-eligibility
     *
     * CUSTOMER phải đăng nhập.
     * authId lấy trực tiếp từ SecurityContext.
     */
    @GetMapping("/deletion-eligibility")
    public ResponseEntity<DeletionEligibilityResponse>
    getDeletionEligibility(
            Authentication authentication
    ) {

        Long authId = currentAuthId(authentication);

        DeletionEligibilityResponse result =
                accountDeletionService.checkEligibility(authId);

        return ResponseEntity.ok(result);
    }

    /*
     * =====================================================
     * XÓA TÀI KHOẢN CUSTOMER
     * =====================================================
     *
     * POST /api/auth/me/deletion
     *
     * Request:
     * {
     *     "password": "mat-khau-hien-tai",
     *     "confirmation": "XOA"
     * }
     *
     * Thành công:
     * HTTP 204 No Content
     */
    @PostMapping("/deletion")
    public ResponseEntity<Void> deleteMyAccount(
            Authentication authentication,
            @Valid @RequestBody DeleteAccountRequest request
    ) {

        Long authId = currentAuthId(authentication);

        accountDeletionService.deleteAccount(
                authId,
                request
        );

        return ResponseEntity.noContent().build();
    }

    /*
     * =====================================================
     * XÁC ĐỊNH CUSTOMER ĐANG ĐĂNG NHẬP
     * =====================================================
     *
     * JwtAuthenticationFilter hiện tại tạo Authentication
     * với principal là CustomUserDetails.
     *
     * Không sử dụng JwtUser ở Auth Service.
     */
    private Long currentAuthId(
            Authentication authentication
    ) {

        if (authentication == null
                || !authentication.isAuthenticated()
                || !(authentication.getPrincipal()
                        instanceof CustomUserDetails userDetails)) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Phiên đăng nhập không hợp lệ."
            );
        }

        /*
         * Không cho tài khoản đã bị xóa
         * hoặc đang xóa thực hiện request.
         */
        if (!userDetails.isEnabled()
                || userDetails.getUser().getDeletedAt() != null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Tài khoản không còn hoạt động."
            );
        }

        return userDetails.getUser().getAuthId();
    }
}
