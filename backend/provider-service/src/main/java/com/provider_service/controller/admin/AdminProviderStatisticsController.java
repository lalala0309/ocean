package com.provider_service.controller.admin;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.provider_service.repository.ProviderProfileRepository;

import lombok.RequiredArgsConstructor;

/**
 * Admin xem số lượng nhà cung cấp.
 * Chỉ ADMIN mới gọi được (người khác nhận 403).
 */
@RestController
@RequestMapping("/api/providers/admin/statistics")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminProviderStatisticsController {

    private final ProviderProfileRepository providerProfileRepository;

    // GET /api/providers/admin/statistics/count
    @GetMapping("/count")
    public CountResponse countActiveProviders() {
        return new CountResponse(
                providerProfileRepository.countByStatus("ACTIVE"));
    }

    public record CountResponse(long count) {}
}