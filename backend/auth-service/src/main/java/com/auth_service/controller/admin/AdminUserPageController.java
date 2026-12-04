package com.auth_service.controller.admin;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.auth_service.dto.UserResponseDTO;
import com.auth_service.entity.AuthUser;
import com.auth_service.repository.AuthUserRepository;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/users/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminUserPageController {

    private final AuthUserRepository authUserRepository;

    @GetMapping("/page")
    public Map<String, Object> getUsersPage(
            @RequestParam List<String> roles,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) List<Long> extraIds,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        String statusFilter = status == null || status.isBlank() ? null : status.trim();
        String keywordFilter = keyword == null || keyword.isBlank() ? null : keyword.trim();

        var result = authUserRepository.searchAdminUsers(
                roles,
                statusFilter,
                keywordFilter,
                // -1 để câu IN không bị rỗng
                extraIds == null || extraIds.isEmpty() ? List.of(-1L) : extraIds,
                PageRequest.of(
                        Math.max(page, 0),
                        Math.min(Math.max(size, 1), 50),
                        Sort.by("authId")));

        List<Map<String, Object>> counts = new ArrayList<>();

        for (Object[] row : authUserRepository.countByRolesGrouped(roles)) {
            counts.add(Map.of(
                    "role", String.valueOf(row[0]),
                    "status", String.valueOf(row[1]),
                    "total", row[2]));
        }

        return Map.of(
                "content", result.getContent().stream().map(this::toDto).toList(),
                "page", result.getNumber(),
                "size", result.getSize(),
                "totalElements", result.getTotalElements(),
                "counts", counts);
    }

    private UserResponseDTO toDto(AuthUser user) {
        return UserResponseDTO.builder()
                .authId(user.getAuthId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .avatarUrl(user.getAvatarUrl())
                .role(user.getRole() != null ? user.getRole().getName() : null)
                .status(user.getStatus())
                .createdAt(user.getCreatedAt())
                .build();
    }
}