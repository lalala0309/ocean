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
            return GuestSearchResponseDTO.builder()
                    .providers(List.of())
                    .packages(List.of())
                    .totalProviders(0)
                    .totalPackages(0)
                    .build();
        }

        List<PublicPackageSearchDTO> packages =
                serviceClient.searchPackages(searchKeyword, categoryId);

        List<ProviderSearchItemDTO> providersByName =
                searchKeyword.isBlank()
                        ? List.of()
                        : providerClient.searchProviders(searchKeyword);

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

        List<ProviderSearchItemDTO> providers = new ArrayList<>(providerMap.values());

        Map<Long, ProviderSearchItemDTO> providerLookup = new LinkedHashMap<>();
        for (ProviderSearchItemDTO provider : providers) {
            if (provider.getProfileId() != null) {
                providerLookup.put(provider.getProfileId(), provider);
            }
        }

        List<PublicPackageSearchDTO> enrichedPackages = packages.stream()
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

        return GuestSearchResponseDTO.builder()
                .providers(providers)
                .packages(enrichedPackages)
                .totalProviders(providers.size())
                .totalPackages(enrichedPackages.size())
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