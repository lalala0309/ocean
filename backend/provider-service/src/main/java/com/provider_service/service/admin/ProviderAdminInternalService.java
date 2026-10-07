package com.provider_service.service.admin;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.provider_service.client.AreaClient;
import com.provider_service.dto.admin.ProviderAdminSummaryDTO;
import com.provider_service.entity.ProviderAddress;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.ProviderAddressRepository;
import com.provider_service.repository.ProviderProfileRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderAdminInternalService {

    private final ProviderProfileRepository providerProfileRepository;

    private final ProviderAddressRepository providerAddressRepository;

    private final AreaClient areaClient;

    @Transactional(readOnly = true)
    public ProviderAdminSummaryDTO getByProfileId(
            Long profileId) {
        ProviderProfile profile = providerProfileRepository
                .findById(profileId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy nhà cung cấp có ID: "
                                + profileId));

        ProviderAddress address = providerAddressRepository
                .findByProvider_ProfileIdAndIsPrimaryTrue(
                        profileId)
                .orElse(null);

        return ProviderAdminSummaryDTO.builder()
                .profileId(
                        profile.getProfileId())
                .userId(
                        profile.getUserId())
                .providerType(
                        profile.getProviderType())
                .shopName(
                        profile.getShopName())
                .description(
                        profile.getDescription())
                .avatarUrl(
                        profile.getAvatarUrl())
                .coverUrl(
                        profile.getCoverUrl())
                .phone(
                        profile.getPhone())
                .status(
                        profile.getStatus())
                .isOpen(
                        profile.getIsOpen())
                .ratingAvg(
                        profile.getRatingAvg())
                .ratingCount(
                        profile.getRatingCount())
                .bookingCount(
                        profile.getBookingCount())
                .ratingSum(
                        profile.getRatingSum())
                .serviceCategoryId(
                        profile.getServiceCategoryId())
                .experienceDescription(
                        profile.getExperienceDescription())
                .experienceYears(
                        profile.getExperienceYears())
                .createdAt(
                        profile.getCreatedAt())
                .updatedAt(
                        profile.getUpdatedAt())
                .address(
                        toAddressInfo(address))
                .build();
    }

    private ProviderAdminSummaryDTO.AddressInfo toAddressInfo(
            ProviderAddress address) {
        if (address == null) {
            return null;
        }

        String addressText = normalize(
                address.getAddressText());

        String communeCode = normalize(
                address.getCommuneCode());

        String provinceCode = normalize(
                address.getProvinceCode());

        String communeName = null;
        String provinceName = null;

        try {
            if (StringUtils.hasText(
                    communeCode)) {
                communeName = normalize(
                        areaClient
                                .getCommune(
                                        communeCode)
                                .getName());
            }
        } catch (Exception ignored) {
            communeName = null;
        }

        try {
            if (StringUtils.hasText(
                    provinceCode)) {
                provinceName = normalize(
                        areaClient
                                .getProvince(
                                        provinceCode)
                                .getName());
            }
        } catch (Exception ignored) {
            provinceName = null;
        }

        return ProviderAdminSummaryDTO.AddressInfo
                .builder()
                .addressId(
                        address.getAddressId())
                .locationType(
                        address.getLocationType())
                .addressText(
                        addressText)
                .communeCode(
                        communeCode)
                .communeName(
                        communeName)
                .provinceCode(
                        provinceCode)
                .provinceName(
                        provinceName)
                .fullAddress(
                        buildFullAddress(
                                addressText,
                                communeName,
                                provinceName))
                .isPrimary(
                        address.getIsPrimary())
                .note(
                        address.getNote())
                .build();
    }

    private String buildFullAddress(
            String addressText,
            String communeName,
            String provinceName) {
        List<String> parts = new ArrayList<>();

        addPart(
                parts,
                addressText);

        addPart(
                parts,
                communeName);

        addPart(
                parts,
                provinceName);

        if (parts.isEmpty()) {
            return null;
        }

        return String.join(
                ", ",
                parts);
    }

    private void addPart(
            List<String> parts,
            String value) {
        String normalized = normalize(value);

        if (normalized != null) {
            parts.add(normalized);
        }
    }

    private String normalize(
            String value) {
        if (value == null
                || value.isBlank()) {
            return null;
        }

        return value.trim();
    }
}
