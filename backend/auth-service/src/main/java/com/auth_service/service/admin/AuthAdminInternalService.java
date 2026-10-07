package com.auth_service.service.admin;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.auth_service.dto.admin.AdminBasicUserDTO;
import com.auth_service.repository.AuthUserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthAdminInternalService {

    private final AuthUserRepository authUserRepository;

    @Transactional(readOnly = true)
    public List<AdminBasicUserDTO> getBasicUsers(
            List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }

        List<Long> uniqueIds = ids.stream()
                .filter(id -> id != null)
                .distinct()
                .toList();

        if (uniqueIds.isEmpty()) {
            return List.of();
        }

        return authUserRepository
                .findAllById(uniqueIds)
                .stream()
                .map(user -> AdminBasicUserDTO.builder()
                        .authId(
                                user.getAuthId())
                        .fullName(
                                user.getFullName())
                        .avatarUrl(
                                user.getAvatarUrl())
                        .build())
                .toList();
    }
}
