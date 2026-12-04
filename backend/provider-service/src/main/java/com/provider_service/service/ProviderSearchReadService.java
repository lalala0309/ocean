package com.provider_service.service;

import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.stereotype.Service;

import com.provider_service.dto.AuthUserInfoDTO;
import com.provider_service.dto.ProviderSearchSuggestionDTO;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.ProviderProfileRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderSearchReadService {

    private final ProviderProfileRepository providerProfileRepository;

    private final AuthUserBatchLoader authUserBatchLoader;

    // =========================================================
    // LẤY DỮ LIỆU NHÀ CUNG CẤP PHỤC VỤ GỢI Ý TÌM KIẾM
    // =========================================================

    public List<ProviderSearchSuggestionDTO> getSuggestionSources(
            List<Long> providerIds) {

        if (providerIds == null || providerIds.isEmpty()) {
            return List.of();
        }

        List<Long> validIds = providerIds.stream()
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        if (validIds.isEmpty()) {
            return List.of();
        }

        List<ProviderProfile> profiles = providerProfileRepository
                .findByProfileIdInAndStatusNot(validIds, "BANNED");

        // Gọi auth theo lô, thay vì mỗi nhà cung cấp một lần
        Map<Long, AuthUserInfoDTO> owners = authUserBatchLoader.loadByIds(
                profiles.stream()
                        .map(ProviderProfile::getUserId)
                        .toList());

        return profiles.stream()
                .filter(profile -> {
                    // Giữ nguyên bước kiểm tra tài khoản
                    AuthUserInfoDTO owner = owners.get(profile.getUserId());
                    return owner != null && !"BANNED".equals(owner.getStatus());
                })
                // Chỉ trả về dữ liệu cần cho Search
                .map(profile -> new ProviderSearchSuggestionDTO(
                        profile.getProfileId(),
                        profile.getShopName()))
                .toList();
    }
}