package com.provider_service.service.internal;

import java.util.List;

import org.springframework.stereotype.Service;

import com.provider_service.repository.ProviderAddressRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderInternalAreaService {

    private final ProviderAddressRepository providerAddressRepository;

    public List<Long> getProviderIdsByLocation(
            String provinceCode,
            String communeCode) {

        String normalizedProvinceCode = normalize(provinceCode);

        String normalizedCommuneCode = normalize(communeCode);

        /*
         * Không truyền khu vực
         * => không cần xử lý.
         *
         * SERVICE-SERVICE bình thường cũng sẽ không gọi API
         * trong trường hợp này.
         *
         * Nhưng nếu có gọi nhầm thì trả [] thay vì trả toàn bộ Provider.
         */
        if (normalizedProvinceCode == null
                && normalizedCommuneCode == null) {

            return List.of();
        }

        return providerAddressRepository
                .findProviderIdsByLocation(
                        normalizedProvinceCode,
                        normalizedCommuneCode);
    }

    private String normalize(String value) {

        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }
}
