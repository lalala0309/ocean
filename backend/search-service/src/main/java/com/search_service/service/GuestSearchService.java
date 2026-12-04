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

    // =====================================================
    // SEARCH
    // =====================================================

    public GuestSearchResponseDTO search(
            String keyword,
            Long categoryId
    ) {

        String searchKeyword =
                keyword == null ? "" : keyword.trim();

        if (searchKeyword.isBlank()
                && categoryId == null) {

            return emptyResponse();
        }

        if (categoryId != null) {
            return searchByCategory(categoryId);
        }

        return searchByKeyword(searchKeyword);
    }

    // =====================================================
    // SEARCH BY KEYWORD
    // =====================================================

    private GuestSearchResponseDTO searchByKeyword(
            String keyword
    ) {

        List<PublicPackageSearchDTO> packages =
                serviceClient.searchPackages(
                        keyword,
                        null
                );

        List<ProviderSearchItemDTO> providersByName =
                keyword.isBlank()
                        ? List.of()
                        : providerClient.searchProviders(
                                keyword
                        );

        List<Long> providerIdsFromPackages =
                extractProviderIds(packages);

        List<ProviderSearchItemDTO> providersByPackages =
                providerIdsFromPackages.isEmpty()
                        ? List.of()
                        : providerClient
                                .getProviderSearchItemsByIds(
                                        providerIdsFromPackages
                                );

        Map<Long, ProviderSearchItemDTO> providerMap =
                new LinkedHashMap<>();

        addProviders(
                providerMap,
                providersByName
        );

        addProviders(
                providerMap,
                providersByPackages
        );

        List<ProviderSearchItemDTO> providers =
                new ArrayList<>(
                        providerMap.values()
                );

        List<PublicPackageSearchDTO> enrichedPackages =
                enrichPackagesWithProviderInfo(
                        packages,
                        providerMap
                );

        return GuestSearchResponseDTO.builder()
                .providers(providers)
                .packages(enrichedPackages)
                .totalProviders(providers.size())
                .totalPackages(enrichedPackages.size())
                .build();
    }

    // =====================================================
    // SEARCH BY CATEGORY
    // =====================================================

    private GuestSearchResponseDTO searchByCategory(
            Long categoryId
    ) {

        List<PublicPackageSearchDTO> packages =
                serviceClient.searchPackages(
                        "",
                        categoryId
                );

        List<Long> providerIds =
                extractProviderIds(packages);

        List<ProviderSearchItemDTO> providers =
                providerIds.isEmpty()
                        ? List.of()
                        : providerClient
                                .getProviderSearchItemsByIds(
                                        providerIds
                                );

        Map<Long, ProviderSearchItemDTO> providerMap =
                new LinkedHashMap<>();

        addProviders(
                providerMap,
                providers
        );

        List<PublicPackageSearchDTO> enrichedPackages =
                enrichPackagesWithProviderInfo(
                        packages,
                        providerMap
                );

        return GuestSearchResponseDTO.builder()
                .providers(providers)
                .packages(enrichedPackages)
                .totalProviders(providers.size())
                .totalPackages(enrichedPackages.size())
                .build();
    }

    // =====================================================
    // EXTRACT PROVIDER IDS
    // =====================================================

    private List<Long> extractProviderIds(
            List<PublicPackageSearchDTO> packages
    ) {

        return packages.stream()
                .map(this::resolveProviderId)
                .filter(id -> id != null)
                .distinct()
                .toList();
    }

    // =====================================================
    // BUILD PROVIDER LOOKUP
    // =====================================================

    private void addProviders(
            Map<Long, ProviderSearchItemDTO> providerMap,
            List<ProviderSearchItemDTO> providers
    ) {

        for (ProviderSearchItemDTO provider : providers) {

            if (provider.getProfileId() != null) {

                providerMap.put(
                        provider.getProfileId(),
                        provider
                );
            }
        }
    }

    // =====================================================
    // ENRICH PACKAGES
    // =====================================================

    private List<PublicPackageSearchDTO>
    enrichPackagesWithProviderInfo(
            List<PublicPackageSearchDTO> packages,
            Map<Long, ProviderSearchItemDTO> providerMap
    ) {

        return packages.stream()
                .map(pkg -> {

                    Long providerId =
                            resolveProviderId(pkg);

                    ProviderSearchItemDTO provider =
                            providerMap.get(providerId);

                    if (provider != null) {

                        pkg.setProviderName(
                                provider.getShopName()
                        );

                        pkg.setProviderAvatar(
                                provider.getAvatarUrl()
                        );
                    }

                    return pkg;
                })
                .toList();
    }

    // =====================================================
    // RESOLVE PROVIDER ID
    // =====================================================

    private Long resolveProviderId(
            PublicPackageSearchDTO pkg
    ) {

        if (pkg == null) {
            return null;
        }

        if (pkg.getCategoryProviderId() != null) {

            return pkg.getCategoryProviderId();
        }

        return pkg.getProviderId();
    }

    // =====================================================
    // EMPTY RESPONSE
    // =====================================================

    private GuestSearchResponseDTO emptyResponse() {

        return GuestSearchResponseDTO.builder()
                .providers(List.of())
                .packages(List.of())
                .totalProviders(0)
                .totalPackages(0)
                .build();
    }
}