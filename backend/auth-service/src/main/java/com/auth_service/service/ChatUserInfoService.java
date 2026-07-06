package com.auth_service.service;

import org.springframework.stereotype.Service;

import com.auth_service.dto.chat.ChatUserInfoResponseDTO;
import com.auth_service.entity.AuthUser;
import com.auth_service.repository.AuthUserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ChatUserInfoService {

    private final AuthUserRepository authUserRepository;

    public ChatUserInfoResponseDTO getChatUserInfo(Long userId) {

        AuthUser user = authUserRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng"));

        return ChatUserInfoResponseDTO.builder()
                .authId(user.getAuthId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .avatarUrl(user.getAvatarUrl())
                .status(user.getStatus())
                .roleName(user.getRole() != null ? user.getRole().getName() : null)
                .roleDisplay(user.getRole() != null ? user.getRole().getDisplayName() : null)
                .build();
    }
}
