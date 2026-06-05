package com.provider_service.service;

import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.provider_service.client.AuthClient;
import com.provider_service.dto.AuthUserInfoDTO;
import com.provider_service.dto.ProviderProfileResponseDTO;
import com.provider_service.dto.UpdateProviderProfileRequestDTO;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.ProviderProfileRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderProfileService {

    private final ProviderProfileRepository providerProfileRepository;
    private final AuthClient authClient;

    public ProviderProfileResponseDTO getProfileByUserId(Long userId) {
        ProviderProfile profile = providerProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ nhà cung cấp"));

        AuthUserInfoDTO owner = authClient.getUserInfoById(userId);

        return toResponseDTO(profile, owner);
    }

    @Transactional
    public ProviderProfileResponseDTO updateProfile(
            Long userId,
            UpdateProviderProfileRequestDTO request) {

        ProviderProfile profile = providerProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy hồ sơ nhà cung cấp"));

        if (request.getShopName() != null && !request.getShopName().isBlank()) {
            profile.setShopName(request.getShopName());
        }

        if (request.getDescription() != null) {
            profile.setDescription(request.getDescription());
        }

        if (request.getShopPhone() != null && !request.getShopPhone().isBlank()) {
            profile.setPhone(request.getShopPhone());
        }

        if (request.getAvatarUrl() != null && !request.getAvatarUrl().isBlank()) {
            profile.setAvatarUrl(request.getAvatarUrl());
        }

        if (request.getCoverUrl() != null && !request.getCoverUrl().isBlank()) {
            profile.setCoverUrl(request.getCoverUrl());
        }

        profile.setUpdatedAt(LocalDateTime.now());

        ProviderProfile savedProfile = providerProfileRepository.save(profile);

        AuthUserInfoDTO owner = authClient.getUserInfoById(userId);

        return toResponseDTO(savedProfile, owner);
    }

    private ProviderProfileResponseDTO toResponseDTO(
            ProviderProfile profile,
            AuthUserInfoDTO owner) {

        return ProviderProfileResponseDTO.builder()
                .profileId(profile.getProfileId())
                .userId(profile.getUserId())

                .providerType(profile.getProviderType())
                .shopName(profile.getShopName())
                .description(profile.getDescription())
                .avatarUrl(profile.getAvatarUrl())
                .coverUrl(profile.getCoverUrl())
                .shopPhone(profile.getPhone())

                .status(profile.getStatus())
                .isOpen(profile.getIsOpen())
                .ratingAvg(profile.getRatingAvg())
                .ratingCount(profile.getRatingCount())
                .createdAt(profile.getCreatedAt())
                .updatedAt(profile.getUpdatedAt())

                .ownerFullName(owner.getFullName())
                .ownerEmail(owner.getEmail())
                .ownerPhone(owner.getPhone())
                .ownerDateOfBirth(owner.getDateOfBirth())
                .ownerGender(owner.getGender())

                .build();
    }
}
