package com.auth_service.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.auth_service.dto.chat.ChatUserInfoResponseDTO;
import com.auth_service.repository.AuthUserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ChatUserInfoService {

    // Repository đọc thông tin cần thiết cho chat, không tải toàn bộ entity.
    private final AuthUserRepository authUserRepository;

    /** Lấy thông tin chat bằng một truy vấn projection và LEFT JOIN Role. */
    @Transactional(readOnly = true)
    public ChatUserInfoResponseDTO getChatUserInfo(Long userId) {
        // Giữ hành vi kiểm tra ID null của findById cũ.
        if (userId == null) {
            throw new IllegalArgumentException("The given id must not be null");
        }
        var user = authUserRepository.findChatUserInfoById(userId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng"));

        return ChatUserInfoResponseDTO.builder()
                .authId(user.getAuthId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .avatarUrl(user.getAvatarUrl())
                .status(user.getStatus())
                .roleName(user.getRoleName())
                .roleDisplay(user.getRoleDisplay())
                .build();
    }
}
