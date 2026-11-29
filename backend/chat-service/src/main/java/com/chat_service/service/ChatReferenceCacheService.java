package com.chat_service.service;

import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import com.chat_service.client.AuthClient;
import com.chat_service.config.CacheConfig;
import com.chat_service.dto.client.auth.UserInfoResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ChatReferenceCacheService {
    /** Gọi Auth Service lấy thông tin người dùng trực tiếp. */
    private final AuthClient authClient;

    /** DTO bất biến chỉ chứa tên và avatar, không lưu dữ liệu nhạy cảm. */
    public record UserDisplay(String fullName, String avatarUrl) {
    }

    // Viewer-scoped display cache. Call only after existing room membership checks.
    // Default Spring key contains both viewerId and targetUserId.
    /** Cache tên và avatar theo cặp viewer/target; không cache quyền hay lỗi. */
    @Cacheable(cacheNames = CacheConfig.USER_INFO_CACHE, sync = true)
    public UserDisplay getUserDisplay(Long viewerId, Long targetUserId) {
        UserInfoResponse user = authClient.getUserInfo(targetUserId);
        if (user == null) {
            throw new IllegalStateException("Không tìm thấy thông tin người dùng");
        }
        return new UserDisplay(user.getFullName(), user.getAvatarUrl());
    }
}
