package com.search_service.service;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.search_service.client.AuthClient;
import com.search_service.client.ProviderClient;
import com.search_service.client.ServiceSearchClient;
import com.search_service.dto.AuthLocationDTO;
import com.search_service.dto.MapPackageSearchDTO;
import com.search_service.dto.MapProviderSearchRequestDTO;
import com.search_service.dto.MapProviderSearchResponseDTO;
import com.search_service.dto.ProviderMapInfoDTO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MapProviderSearchService {

    private final ServiceSearchClient serviceSearchClient;
    private final ProviderClient providerClient;
    private final AuthClient authClient;

    public List<MapProviderSearchResponseDTO> search(
            MapProviderSearchRequestDTO request
    ) {
        validateRequest(request);

        List<MapPackageSearchDTO> packages =
                serviceSearchClient.findPackagesForMapSearch(
                        request.getServiceCategoryId(),
                        request.getMinPrice(),
                        request.getMaxPrice()
                );

        if (packages == null || packages.isEmpty()) {
            return List.of();
        }

        Map<Long, Long> providerMinPriceMap = packages.stream()
                .filter(item -> item.getProviderId() != null)
                .collect(Collectors.groupingBy(
                        MapPackageSearchDTO::getProviderId,
                        LinkedHashMap::new,
                        Collectors.collectingAndThen(
                                Collectors.minBy(
                                        Comparator.comparing(MapPackageSearchDTO::getBasePrice)
                                ),
                                optional -> optional
                                        .map(MapPackageSearchDTO::getBasePrice)
                                        .map(BigDecimal::longValue)
                                        .orElse(0L)
                        )
                ));

        if (providerMinPriceMap.isEmpty()) {
            return List.of();
        }

        List<Long> profileIds = providerMinPriceMap.keySet()
                .stream()
                .toList();

        Map<Long, List<MapPackageSearchDTO>> packageMap = packages.stream()
                .filter(item -> item.getProviderId() != null)
                .collect(Collectors.groupingBy(MapPackageSearchDTO::getProviderId));

        List<ProviderMapInfoDTO> providers =
                providerClient.getProviderMapInfo(profileIds);

        if (providers == null || providers.isEmpty()) {
            return List.of();
        }

        List<Long> authIds = providers.stream()
                .map(ProviderMapInfoDTO::getUserId)
                .filter(id -> id != null)
                .distinct()
                .toList();

        List<AuthLocationDTO> authLocations = authIds.isEmpty()
                ? List.of()
                : authClient.getLocationsByAuthIds(authIds);

        Map<Long, AuthLocationDTO> authLocationMap = authLocations.stream()
                .filter(item -> item.getAuthId() != null)
                .collect(Collectors.toMap(
                        AuthLocationDTO::getAuthId,
                        item -> item,
                        (oldValue, newValue) -> oldValue
                ));

        return providers.stream()
                .map(provider -> {
                    Double providerLongitude;
                    Double providerLatitude;

                    AuthLocationDTO authLocation =
                            authLocationMap.get(provider.getUserId());

                    if ("ORGANIZATION".equalsIgnoreCase(provider.getProviderType())) {
                        if (provider.getLongitude() != null &&
                                provider.getLatitude() != null) {

                            providerLongitude = provider.getLongitude();
                            providerLatitude = provider.getLatitude();

                        } else if (authLocation != null) {

                            providerLongitude = authLocation.getLongitude();
                            providerLatitude = authLocation.getLatitude();

                        } else {
                            return null;
                        }
                    } else {
                        if (authLocation == null) {
                            return null;
                        }

                        providerLongitude = authLocation.getLongitude();
                        providerLatitude = authLocation.getLatitude();
                    }

                    if (providerLongitude == null || providerLatitude == null) {
                        return null;
                    }

                    double distanceKm = calculateDistanceKm(
                            request.getLatitude(),
                            request.getLongitude(),
                            providerLatitude,
                            providerLongitude
                    );

                    if (distanceKm > request.getRadiusKm()) {
                        return null;
                    }

                    return MapProviderSearchResponseDTO.builder()
                            .providerId(provider.getProfileId())
                            .userId(provider.getUserId())
                            .shopName(provider.getShopName())
                            .avatarUrl(provider.getAvatarUrl())
                            .longitude(providerLongitude)
                            .latitude(providerLatitude)
                            .distanceKm(round(distanceKm))
                            .minPrice(providerMinPriceMap.get(provider.getProfileId()))
                            .ratingAvg(provider.getRatingAvg())
                            .isOpen(provider.getIsOpen())
                            .packages(packageMap.getOrDefault(provider.getProfileId(), List.of()))
                            .build();
                })
                .filter(item -> item != null)
                .sorted(Comparator.comparing(MapProviderSearchResponseDTO::getDistanceKm))
                .toList();
    }

    private void validateRequest(MapProviderSearchRequestDTO request) {
        if (request.getLongitude() == null || request.getLatitude() == null) {
            throw new RuntimeException("Thiếu vị trí hiện tại của khách hàng.");
        }

        if (request.getRadiusKm() == null || request.getRadiusKm() <= 0) {
            throw new RuntimeException("Bán kính tìm kiếm không hợp lệ.");
        }
    }

    private double calculateDistanceKm(
            double lat1,
            double lon1,
            double lat2,
            double lon2
    ) {
        final int earthRadiusKm = 6371;

        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);

        double a =
                Math.sin(dLat / 2) * Math.sin(dLat / 2)
                        + Math.cos(Math.toRadians(lat1))
                        * Math.cos(Math.toRadians(lat2))
                        * Math.sin(dLon / 2)
                        * Math.sin(dLon / 2);

        double c = 2 * Math.atan2(
                Math.sqrt(a),
                Math.sqrt(1 - a)
        );

        return earthRadiusKm * c;
    }

    private double round(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}