package com.auth_service.controller;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.auth_service.dto.UserInfoResponseDTO;
import com.auth_service.entity.AuthUser;
import com.auth_service.repository.AuthUserRepository;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth/internal/users")
@RequiredArgsConstructor
public class AuthUserBatchInternalController {

    private static final int MAX_IDS = 100;

    private final AuthUserRepository authUserRepository;

    @Value("${internal.service-key}")
    private String internalServiceKey;

    /** Lấy thông tin nhiều tài khoản trong một lần gọi. */
    @PostMapping("/by-ids")
    public List<UserInfoResponseDTO> getUsersByIds(
            @RequestBody List<Long> authIds,
            @RequestHeader(value = "X-Internal-Service-Key", required = false) String providedKey) {

        requireInternalKey(providedKey);

        if (authIds == null || authIds.isEmpty()) {
            return List.of();
        }

        if (authIds.size() > MAX_IDS) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tối đa " + MAX_IDS + " tài khoản mỗi lần.");
        }

        return authUserRepository.findAllById(authIds)
                .stream()
                .map(this::toDto)
                .toList();
    }

    /** Tìm ID tài khoản theo họ tên. */
    @PostMapping("/ids-by-name")
    public List<Long> findIdsByName(
            @RequestParam("keyword") String keyword,
            @RequestHeader(value = "X-Internal-Service-Key", required = false) String providedKey) {

        requireInternalKey(providedKey);

        if (keyword == null || keyword.isBlank()) {
            return List.of();
        }

        return authUserRepository.findIdsByFullName(keyword.trim());
    }

    private UserInfoResponseDTO toDto(AuthUser user) {
        // Hết hạn tạm khóa thì coi như ACTIVE (chỉ đọc, không ghi database)
        boolean suspensionExpired = "SUSPENDED".equalsIgnoreCase(user.getStatus())
                && user.getSuspendedUntil() != null
                && !user.getSuspendedUntil().isAfter(LocalDateTime.now());

        return UserInfoResponseDTO.builder()
                .authId(user.getAuthId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .dateOfBirth(user.getDateOfBirth())
                .gender(user.getGender())
                .avatarUrl(user.getAvatarUrl())
                .coverUrl(user.getCoverUrl())
                .status(suspensionExpired ? "ACTIVE" : user.getStatus())
                .lastLoginAt(user.getLastLoginAt())
                .build();
    }

    private void requireInternalKey(String providedKey) {
        if (internalServiceKey == null
                || internalServiceKey.isBlank()
                || providedKey == null
                || !MessageDigest.isEqual(
                        internalServiceKey.getBytes(StandardCharsets.UTF_8),
                        providedKey.getBytes(StandardCharsets.UTF_8))) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Không có quyền gọi API nội bộ.");
        }
    }
}