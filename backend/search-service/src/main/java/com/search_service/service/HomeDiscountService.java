package com.search_service.service;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.search_service.client.ProviderClient;
import com.search_service.client.ServiceClient;
import com.search_service.dto.HomeDiscountedServiceDTO;
import com.search_service.dto.ProviderSearchItemDTO;
import com.search_service.dto.external.ServiceDiscountSourceDTO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class HomeDiscountService {

    private static final int DEFAULT_LIMIT = 6;
    private static final int MAX_LIMIT = 20;

    private final ServiceClient serviceClient;
    private final ProviderClient providerClient;

    public List<HomeDiscountedServiceDTO> getDiscountedServices(
            Integer requestedLimit,
            List<Long> excludedServiceIds) {

        int limit = normalizeLimit(requestedLimit);

        List<Long> excludedIds = excludedServiceIds == null
                ? Collections.emptyList()
                : excludedServiceIds.stream()
                        .filter(Objects::nonNull)
                        .distinct()
                        .toList();

        List<ServiceDiscountSourceDTO> discountedServices = serviceClient.getRandomDiscountedServices(
                limit,
                excludedIds);

        if (discountedServices == null
                || discountedServices.isEmpty()) {
            return Collections.emptyList();
        }

        List<Long> providerIds = discountedServices.stream()
                .map(ServiceDiscountSourceDTO::getProviderId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        Map<Long, ProviderSearchItemDTO> providerById = loadProviders(providerIds);

        return discountedServices.stream()
                .map(service -> toHomeDTO(
                        service,
                        providerById.get(service.getProviderId())))
                .toList();
    }

    private Map<Long, ProviderSearchItemDTO> loadProviders(
            List<Long> providerIds) {

        if (providerIds == null || providerIds.isEmpty()) {
            return Collections.emptyMap();
        }

        List<ProviderSearchItemDTO> providers = providerClient.getProviderSearchItemsByIds(
                providerIds);

        if (providers == null || providers.isEmpty()) {
            return Collections.emptyMap();
        }

        return providers.stream()
                .filter(Objects::nonNull)
                .filter(provider -> provider.getProfileId() != null)
                .collect(Collectors.toMap(
                        ProviderSearchItemDTO::getProfileId,
                        Function.identity(),
                        (first, ignored) -> first,
                        LinkedHashMap::new));
    }

    private HomeDiscountedServiceDTO toHomeDTO(
            ServiceDiscountSourceDTO service,
            ProviderSearchItemDTO provider) {

        return HomeDiscountedServiceDTO.builder()
                .serviceId(service.getServiceId())
                .providerId(service.getProviderId())
                .categoryId(service.getCategoryId())
                .serviceName(service.getServiceName())
                .categoryName(service.getCategoryName())
                .serviceImage(service.getImageUrl())
                .shortDescription(
                        service.getShortDescription())
                .serviceBookingCount(
                        service.getBookingCount())
                .serviceRatingCount(
                        service.getRatingCount())
                .serviceRatingAvg(
                        service.getRatingAvg())
                .hasDiscount(service.getHasDiscount())
                .discountScope(
                        service.getDiscountScope())
                .discountType(
                        service.getDiscountType())
                .discountValue(
                        service.getDiscountValue())
                .originalMinPrice(
                        service.getOriginalMinPrice())
                .discountedMinPrice(
                        service.getDiscountedMinPrice())

                .providerName(
                        provider != null
                                ? provider.getShopName()
                                : null)
                .providerAvatar(
                        provider != null
                                ? provider.getAvatarUrl()
                                : null)
                .providerPhone(
                        provider != null
                                ? provider.getPhone()
                                : null)
                .providerStatus(
                        provider != null
                                ? provider.getStatus()
                                : null)
                .providerOpen(
                        provider != null
                                ? provider.getIsOpen()
                                : null)
                .providerRatingAvg(
                        provider != null
                                ? provider.getRatingAvg()
                                : null)
                .providerRatingCount(
                        provider != null
                                ? provider.getRatingCount()
                                : null)
                .provinceCode(
                        provider != null
                                ? provider.getProvinceCode()
                                : null)
                .communeCode(
                        provider != null
                                ? provider.getCommuneCode()
                                : null)
                .addressText(
                        provider != null
                                ? provider.getAddressText()
                                : null)
                .build();
    }

    private int normalizeLimit(Integer requestedLimit) {
        if (requestedLimit == null || requestedLimit <= 0) {
            return DEFAULT_LIMIT;
        }

        return Math.min(requestedLimit, MAX_LIMIT);
    }
}
