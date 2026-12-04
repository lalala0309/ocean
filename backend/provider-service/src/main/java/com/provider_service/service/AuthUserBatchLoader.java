package com.provider_service.service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.provider_service.client.AuthClient;
import com.provider_service.dto.AuthUserInfoDTO;

import lombok.RequiredArgsConstructor;

/** Lấy thông tin nhiều tài khoản từ auth-service theo lô. */
@Component
@RequiredArgsConstructor
public class AuthUserBatchLoader {

    // Bằng giới hạn của API by-ids bên auth-service
    private static final int BATCH_SIZE = 100;

    private final AuthClient authClient;

    @Value("${internal.service-key}")
    private String internalServiceKey;

    public Map<Long, AuthUserInfoDTO> loadByIds(List<Long> authIds) {
        List<Long> ids = authIds.stream()
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        Map<Long, AuthUserInfoDTO> result = new HashMap<>();

        for (int start = 0; start < ids.size(); start += BATCH_SIZE) {
            List<Long> batch = ids.subList(
                    start,
                    Math.min(start + BATCH_SIZE, ids.size()));

            for (AuthUserInfoDTO user : authClient.getUsersByIds(batch, internalServiceKey)) {
                result.put(user.getAuthId(), user);
            }
        }

        return result;
    }
}