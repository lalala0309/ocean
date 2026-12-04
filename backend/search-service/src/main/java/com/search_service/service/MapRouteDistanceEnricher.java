package com.search_service.service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.search_service.client.MapRouteClient;
import com.search_service.dto.MapProviderSearchResponseDTO;
import com.search_service.dto.RouteDistanceRequestDTO;
import com.search_service.dto.RouteDistanceResponseDTO;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class MapRouteDistanceEnricher {

    private static final int MAX_PROVIDERS_PER_REQUEST = 50;

    private final MapRouteClient mapRouteClient;

    @Value("${internal.service-key}")
    private String internalServiceKey;

    // =====================================================
    // ENRICH ROUTE DISTANCE
    // =====================================================

    public void enrich(
            List<MapProviderSearchResponseDTO> providers,
            Double customerLatitude,
            Double customerLongitude
    ) {

        if (providers == null || providers.isEmpty()) {
            return;
        }

        if (!validCoordinates(
                customerLatitude,
                customerLongitude
        )) {
            return;
        }

        providers.stream()
                .filter(Objects::nonNull)
                .forEach(provider ->
                        provider.setRouteDistanceKm(null)
                );

        List<RouteDistanceRequestDTO.OriginDTO> origins =
                providers.stream()
                        .filter(Objects::nonNull)
                        .filter(provider ->
                                provider.getProviderId() != null
                        )
                        .filter(provider ->
                                validCoordinates(
                                        provider.getLatitude(),
                                        provider.getLongitude()
                                )
                        )
                        .map(provider ->
                                new RouteDistanceRequestDTO.OriginDTO(
                                        provider.getProviderId(),
                                        provider.getLatitude(),
                                        provider.getLongitude()
                                )
                        )
                        .toList();

        if (origins.isEmpty()) {
            return;
        }

        try {

            Map<Long, Long> distanceByProviderId =
                    loadRouteDistances(
                            origins,
                            customerLatitude,
                            customerLongitude
                    );

            if (distanceByProviderId.isEmpty()) {
                return;
            }

            for (MapProviderSearchResponseDTO provider
                    : providers) {

                if (provider == null) {
                    continue;
                }

                Long meters =
                        distanceByProviderId.get(
                                provider.getProviderId()
                        );

                if (meters != null) {

                    double kilometers =
                            meters / 1000.0;

                    provider.setRouteDistanceKm(
                            Math.round(
                                    kilometers * 100.0
                            ) / 100.0
                    );
                }
            }

        } catch (Exception exception) {

            log.warn(
                    "Không bổ sung được khoảng cách đường đi: {}",
                    exception.getMessage()
            );
        }
    }

    // =====================================================
    // LOAD ROUTE DISTANCES BY BATCH
    // =====================================================

    private Map<Long, Long> loadRouteDistances(
            List<RouteDistanceRequestDTO.OriginDTO> origins,
            Double customerLatitude,
            Double customerLongitude
    ) {

        Map<Long, Long> distanceByProviderId =
                new HashMap<>();

        for (int start = 0;
                start < origins.size();
                start += MAX_PROVIDERS_PER_REQUEST) {

            int end = Math.min(
                    start + MAX_PROVIDERS_PER_REQUEST,
                    origins.size()
            );

            RouteDistanceRequestDTO batchRequest =
                    new RouteDistanceRequestDTO(
                            customerLatitude,
                            customerLongitude,
                            origins.subList(start, end)
                    );

            try {

                List<RouteDistanceResponseDTO> batchRoutes =
                        mapRouteClient.calculateDistances(
                                internalServiceKey,
                                batchRequest
                        );

                if (batchRoutes == null
                        || batchRoutes.isEmpty()) {

                    continue;
                }

                for (RouteDistanceResponseDTO route
                        : batchRoutes) {

                    if (route == null
                            || route.providerId() == null
                            || route.distanceMeters() == null
                            || route.distanceMeters() < 0) {

                        continue;
                    }

                    distanceByProviderId.putIfAbsent(
                            route.providerId(),
                            route.distanceMeters()
                    );
                }

            } catch (Exception exception) {

                log.error(
                        "MAP ROUTE REQUEST FAILED - batch {}-{}",
                        start,
                        end,
                        exception
                );
            }
        }

        return distanceByProviderId;
    }

    // =====================================================
    // VALIDATE COORDINATES
    // =====================================================

    private boolean validCoordinates(
            Double latitude,
            Double longitude
    ) {

        return latitude != null
                && longitude != null
                && Double.isFinite(latitude)
                && Double.isFinite(longitude)
                && latitude >= -90
                && latitude <= 90
                && longitude >= -180
                && longitude <= 180;
    }
}