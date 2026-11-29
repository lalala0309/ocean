package com.provider_service.service;

import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;

import com.provider_service.client.AuthClient;
import com.provider_service.dto.AuthUserInfoDTO;
import com.provider_service.dto.ProviderSearchSuggestionDTO;
import com.provider_service.repository.ProviderProfileRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderSearchReadService {

    private final ProviderProfileRepository
            providerProfileRepository;

    private final AuthClient authClient;

    // =========================================================
    // LẤY DỮ LIỆU NHÀ CUNG CẤP PHỤC VỤ GỢI Ý TÌM KIẾM
    // =========================================================

    public List<ProviderSearchSuggestionDTO> getSuggestionSources(
            List<Long> providerIds
    ) {

        if (providerIds == null || providerIds.isEmpty()) {

            return List.of();
        }

        List<Long> validIds =
                providerIds.stream()

                        .filter(Objects::nonNull)

                        .distinct()

                        .toList();

        if (validIds.isEmpty()) {

            return List.of();
        }

        return providerProfileRepository

                .findByProfileIdInAndStatusNot(
                        validIds,
                        "BANNED"
                )

                .stream()

                .map(profile -> {

                    // Giữ nguyên bước kiểm tra tài khoản
                    // giống ProviderProfileService hiện tại.

                    AuthUserInfoDTO owner =
                            authClient.getUserInfoById(
                                    profile.getUserId()
                            );

                    if (
                            owner == null
                            || "BANNED".equals(
                                    owner.getStatus()
                            )
                    ) {

                        return null;
                    }

                    // Chỉ trả về dữ liệu cần cho Search.
                    // Không gọi mapper hồ sơ đầy đủ.

                    return new ProviderSearchSuggestionDTO(

                            profile.getProfileId(),

                            profile.getShopName()
                    );
                })

                .filter(Objects::nonNull)

                .toList();
    }
}