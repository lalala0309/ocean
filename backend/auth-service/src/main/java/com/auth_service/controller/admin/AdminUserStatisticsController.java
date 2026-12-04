package com.auth_service.controller.admin;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.auth_service.repository.AuthUserRepository;

import lombok.RequiredArgsConstructor;

/**
 * Admin xem số lượng tài khoản.
 * Chỉ ADMIN mới gọi được (người khác nhận 403).
 */
@RestController
@RequestMapping("/api/users/admin/statistics")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminUserStatisticsController {

    private final AuthUserRepository authUserRepository;

    // GET /api/users/admin/statistics/customers/count
    @GetMapping("/customers/count")
    public CountResponse countActiveCustomers() {
        return new CountResponse(
                authUserRepository.countByRoleAndStatus("CUSTOMER", "ACTIVE"));
    }

    public record CountResponse(long count) {}
}