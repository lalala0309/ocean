
package com.search_service.service;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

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

    private final MapRouteClient mapRouteClient;

    @Value("${internal.service-key}")
    private String internalServiceKey;

    /**
     * Chỉ bổ sung khoảng cách đường đi.
     *
     * Không thay đổi:
     * - distanceKm (Haversine);
     * - danh sách Provider;
     * - thứ tự sắp xếp;
     * - danh sách packages;
     * - bộ lọc bán kính.
     */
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

        // Không giữ giá trị route của lần quét cũ.
        providers.forEach(
                provider -> provider.setRouteDistanceKm(null)
        );

        List<RouteDistanceRequestDTO.OriginDTO> origins =
                providers.stream()
                        .filter(Objects::nonNull)
                        .filter(provider ->
                                provider.getProviderId() != null
                        )
                        .filter(provider -> validCoordinates(
                                provider.getLatitude(),
                                provider.getLongitude()
                        ))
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

                List<RouteDistanceResponseDTO> routes =
                        new java.util.ArrayList<>();

                final int maxProvidersPerRequest = 50;

                for (int start = 0;
                    start < origins.size();
                    start += maxProvidersPerRequest) {

                    int end = Math.min(
                            start + maxProvidersPerRequest,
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

                        if (batchRoutes != null) {
                            routes.addAll(batchRoutes);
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

                if (routes.isEmpty()) {
                    return;
                }


            Map<Long, Long> distanceByProviderId =
                    routes.stream()
                            .filter(Objects::nonNull)
                            .filter(route ->
                                    route.providerId() != null &&
                                    route.distanceMeters() != null &&
                                    route.distanceMeters() >= 0
                            )
                            .collect(Collectors.toMap(
                                    RouteDistanceResponseDTO::providerId,
                                    RouteDistanceResponseDTO::distanceMeters,
                                    (first, ignored) -> first
                            ));

            for (MapProviderSearchResponseDTO provider : providers) {
                if (provider == null) {
                    continue;
                }

                Long meters = distanceByProviderId.get(
                        provider.getProviderId()
                );

                if (meters != null) {
                    double kilometers = meters / 1000.0;

                    provider.setRouteDistanceKm(
                            Math.round(kilometers * 100.0) / 100.0
                    );
                }
            }

        } catch (Exception exception) {
            // Goong/MAP-SERVICE lỗi:
            // vẫn trả kết quả quét cũ, chỉ thiếu routeDistanceKm.
            log.warn(
                    "Không bổ sung được khoảng cách đường đi: {}",
                    exception.getMessage()
            );
        }
    }

    private boolean validCoordinates(
            Double latitude,
            Double longitude
    ) {
        return latitude != null &&
                longitude != null &&
                Double.isFinite(latitude) &&
                Double.isFinite(longitude) &&
                latitude >= -90 &&
                latitude <= 90 &&
                longitude >= -180 &&
                longitude <= 180;
    }
}
