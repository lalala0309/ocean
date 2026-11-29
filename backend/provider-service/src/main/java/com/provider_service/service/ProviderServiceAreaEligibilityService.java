
package com.provider_service.service;

import com.provider_service.repository.ProviderServiceAreaRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ProviderServiceAreaEligibilityService {

    private final ProviderServiceAreaRepository
            providerServiceAreaRepository;

    /**
     * Kiem tra Provider co dang ky phuc vu tai
     * tinh/thanh va xa/phuong duoc cung cap hay khong.
     *
     * providerId la ProviderProfile.profileId,
     * khong phai userId cua chu cua hang.
     *
     * Ham nay chi kiem tra khu vuc.
     * Khong xac nhan booking, khong kiem tra lich ban.
     */
    @Transactional(readOnly = true)
    public boolean isServiceable(
            Long providerId,
            String provinceCode,
            String communeCode
    ) {

        if (providerId == null || providerId <= 0) {
            throw new IllegalArgumentException(
                    "providerId khong hop le"
            );
        }

        if (provinceCode == null
                || provinceCode.isBlank()) {
            throw new IllegalArgumentException(
                    "provinceCode khong duoc de trong"
            );
        }

        if (communeCode == null
                || communeCode.isBlank()) {
            throw new IllegalArgumentException(
                    "communeCode khong duoc de trong"
            );
        }

        // Chi so sanh ma hanh chinh dang String.
        // Khong ep Integer vi ma co the bat dau bang 0.
        return providerServiceAreaRepository
                .existsByProvider_ProfileIdAndProvinceCodeAndCommuneCodeAndIsActiveTrue(
                        providerId,
                        provinceCode.trim(),
                        communeCode.trim()
                );
    }
}
