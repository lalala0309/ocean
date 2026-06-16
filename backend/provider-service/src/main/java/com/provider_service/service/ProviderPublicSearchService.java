package com.provider_service.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.provider_service.dto.ProviderPublicSearchDTO;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.ProviderProfileRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderPublicSearchService {

    private final ProviderProfileRepository providerProfileRepository;

    public List<ProviderPublicSearchDTO> getActiveProviders(Long serviceCategoryId) {
        List<ProviderProfile> providers;

        if (serviceCategoryId != null) {
            providers = providerProfileRepository.findByStatusAndServiceCategoryId(
                    "ACTIVE",
                    serviceCategoryId
            );
        } else {
            providers = providerProfileRepository.findByStatus("ACTIVE");
        }

        return providers.stream()
                .map(this::toDTO)
                .toList();
    }

    private ProviderPublicSearchDTO toDTO(ProviderProfile profile) {
        return ProviderPublicSearchDTO.builder()
                .profileId(profile.getProfileId())
                .userId(profile.getUserId())
                .serviceCategoryId(profile.getServiceCategoryId())
                .shopName(profile.getShopName())
                .description(profile.getDescription())
                .avatarUrl(profile.getAvatarUrl())
                .coverUrl(profile.getCoverUrl())
                .phone(profile.getPhone())
                .isOpen(profile.getIsOpen())
                .ratingAvg(profile.getRatingAvg())
                .ratingCount(profile.getRatingCount())
                .build();
    }
}