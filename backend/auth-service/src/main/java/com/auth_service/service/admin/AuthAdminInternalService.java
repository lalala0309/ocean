package com.auth_service.service.admin;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.auth_service.dto.admin.AdminBasicUserDTO;
import com.auth_service.repository.AuthUserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthAdminInternalService {

    // Giới hạn mỗi câu IN, không cắt bớt kết quả của API cũ.
    private static final int BATCH_SIZE = 500;
    private final AuthUserRepository authUserRepository;

    /** Lấy thông tin cơ bản theo lô, chỉ đọc ba trường cần trả về. */
    @Transactional(readOnly = true)
    public List<AdminBasicUserDTO> getBasicUsers(List<Long> ids) {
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

        List<AdminBasicUserDTO> result = new ArrayList<>();
        for (int start = 0; start < uniqueIds.size();) {
            int end = start + Math.min(BATCH_SIZE, uniqueIds.size() - start);
            var users = authUserRepository.findBasicUsersByIds(uniqueIds.subList(start, end));
            for (var user : users) {
                result.add(AdminBasicUserDTO.builder()
                        .authId(user.getAuthId())
                        .fullName(user.getFullName())
                        .avatarUrl(user.getAvatarUrl())
                        .build());
            }
            start = end;
        }
        return List.copyOf(result);
    }
}
