package com.provider_service.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.ProviderProfileRepository;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/providers/profile/batch")
@RequiredArgsConstructor
public class ProviderProfileBatchController {

    private static final int MAX_IDS = 100;

    private final ProviderProfileRepository providerProfileRepository;

    /** Thông tin cửa hàng của nhiều tài khoản trong một lần gọi. */
    @PostMapping("/by-user-ids")
    public List<Map<String, Object>> getByUserIds(@RequestBody List<Long> userIds) {
        if (userIds == null || userIds.isEmpty()) {
            return List.of();
        }

        if (userIds.size() > MAX_IDS) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tối đa " + MAX_IDS + " tài khoản mỗi lần.");
        }

        return providerProfileRepository.findByUserIdIn(userIds)
                .stream()
                .map(this::toSummary)
                .toList();
    }

    @GetMapping("/user-ids-by-shop")
    public List<Long> findUserIds(@RequestParam("keyword") String keyword) {
        if (keyword == null || keyword.isBlank()) {
            return List.of();
        }

        return providerProfileRepository.findUserIdsByShopKeyword(keyword.trim());
    }

    // Chỉ trả dữ liệu cửa hàng mà bảng danh sách cần
    private Map<String, Object> toSummary(ProviderProfile profile) {
        Map<String, Object> result = new HashMap<>();
        result.put("profileId", profile.getProfileId());
        result.put("userId", profile.getUserId());
        result.put("shopName", profile.getShopName());
        result.put("shopPhone", profile.getPhone());
        result.put("avatarUrl", profile.getAvatarUrl());
        result.put("coverUrl", profile.getCoverUrl());
        result.put("description", profile.getDescription());
        result.put("providerType", profile.getProviderType());
        result.put("isOpen", profile.getIsOpen());
        return result;
    }
}