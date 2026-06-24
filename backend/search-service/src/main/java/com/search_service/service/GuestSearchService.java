package com.search_service.service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.search_service.client.ProviderClient;
import com.search_service.client.ServiceClient;
import com.search_service.dto.GuestSearchResponseDTO;
import com.search_service.dto.ProviderSearchItemDTO;
import com.search_service.dto.PublicPackageSearchDTO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class GuestSearchService {

    private final ProviderClient providerClient;
    private final ServiceClient serviceClient;

    public GuestSearchResponseDTO search(String keyword, Long categoryId) {
        String searchKeyword = keyword == null ? "" : keyword.trim();

        if (searchKeyword.isBlank() && categoryId == null) {
            return emptyResponse();
        }

        /*
         * CASE 1:
         * Có categoryId:
         * - Không lọc theo keyword nữa.
         * - Lấy tất cả dịch vụ/gói thuộc loại dịch vụ đó.
         * - Lấy cửa hàng từ providerId của các gói đó.
         */
        if (categoryId != null) {
            return searchByCategory(categoryId);
        }

        /*
         * CASE 2:
         * Không có categoryId:
         * - Tìm theo keyword.
         * - Backend service-service tìm theo loại dịch vụ, dịch vụ, gói.
         * - Provider-service tìm theo tên cửa hàng.
         * - Trả về packages + providers liên quan.
         */
        return searchByKeyword(searchKeyword);
    }

    private GuestSearchResponseDTO searchByKeyword(String keyword) {
        List<PublicPackageSearchDTO> packages =
                serviceClient.searchPackages(keyword, null);

        List<ProviderSearchItemDTO> providersByName =
                keyword.isBlank()
                        ? List.of()
                        : providerClient.searchProviders(keyword);

        List<Long> providerIdsFromPackages = packages.stream()
                .map(this::resolveProviderId)
                .filter(id -> id != null)
                .distinct()
                .toList();

        List<ProviderSearchItemDTO> providersByPackages =
                providerIdsFromPackages.isEmpty()
                        ? List.of()
                        : providerClient.getProviderSearchItemsByIds(providerIdsFromPackages);

        Map<Long, ProviderSearchItemDTO> providerMap = new LinkedHashMap<>();

        for (ProviderSearchItemDTO provider : providersByName) {
            if (provider.getProfileId() != null) {
                providerMap.put(provider.getProfileId(), provider);
            }
        }

        for (ProviderSearchItemDTO provider : providersByPackages) {
            if (provider.getProfileId() != null) {
                providerMap.put(provider.getProfileId(), provider);
            }
        }

        List<ProviderSearchItemDTO> providers =
                new ArrayList<>(providerMap.values());

        List<PublicPackageSearchDTO> enrichedPackages =
                enrichPackagesWithProviderInfo(packages, providers);

        return GuestSearchResponseDTO.builder()
                .providers(providers)
                .packages(enrichedPackages)
                .totalProviders(providers.size())
                .totalPackages(enrichedPackages.size())
                .build();
    }

    private GuestSearchResponseDTO searchByCategory(Long categoryId) {
        /*
         * Gửi keyword rỗng + categoryId xuống service-service.
         * ServicePackageRepository.searchPublicPackages đang hỗ trợ:
         * - categoryId != null
         * - keyword rỗng
         * => lấy tất cả package thuộc loại dịch vụ đó.
         */
        List<PublicPackageSearchDTO> packages =
                serviceClient.searchPackages("", categoryId);

        List<Long> providerIdsFromPackages = packages.stream()
                .map(this::resolveProviderId)
                .filter(id -> id != null)
                .distinct()
                .toList();

        List<ProviderSearchItemDTO> providers =
                providerIdsFromPackages.isEmpty()
                        ? List.of()
                        : providerClient.getProviderSearchItemsByIds(providerIdsFromPackages);

        List<PublicPackageSearchDTO> enrichedPackages =
                enrichPackagesWithProviderInfo(packages, providers);

        return GuestSearchResponseDTO.builder()
                .providers(providers)
                .packages(enrichedPackages)
                .totalProviders(providers.size())
                .totalPackages(enrichedPackages.size())
                .build();
    }

    private List<PublicPackageSearchDTO> enrichPackagesWithProviderInfo(
            List<PublicPackageSearchDTO> packages,
            List<ProviderSearchItemDTO> providers) {

        Map<Long, ProviderSearchItemDTO> providerLookup = new LinkedHashMap<>();

        for (ProviderSearchItemDTO provider : providers) {
            if (provider.getProfileId() != null) {
                providerLookup.put(provider.getProfileId(), provider);
            }
        }

        return packages.stream()
                .map(pkg -> {
                    Long providerId = resolveProviderId(pkg);
                    ProviderSearchItemDTO provider = providerLookup.get(providerId);

                    if (provider != null) {
                        pkg.setProviderName(provider.getShopName());
                        pkg.setProviderAvatar(provider.getAvatarUrl());
                    }

                    return pkg;
                })
                .toList();
    }

    private GuestSearchResponseDTO emptyResponse() {
        return GuestSearchResponseDTO.builder()
                .providers(List.of())
                .packages(List.of())
                .totalProviders(0)
                .totalPackages(0)
                .build();
    }

    private Long resolveProviderId(PublicPackageSearchDTO pkg) {
        if (pkg == null) {
            return null;
        }

        if (pkg.getCategoryProviderId() != null) {
            return pkg.getCategoryProviderId();
        }

        return pkg.getProviderId();
    }
}

