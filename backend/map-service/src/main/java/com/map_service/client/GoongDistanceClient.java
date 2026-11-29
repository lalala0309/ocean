
package com.map_service.client;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import com.fasterxml.jackson.databind.JsonNode;
import com.map_service.dto.RouteDistanceRequestDTO.OriginDTO;

@Component
public class GoongDistanceClient {

    private final RestClient restClient;
    private final String apiKey;
    private final String vehicle;

    public GoongDistanceClient(
            @Value("${goong.api.base-url}")
            String baseUrl,

            @Value("${goong.api.key:}")
            String apiKey,

            @Value("${goong.distance.vehicle:motorcycle}")
            String vehicle,

            @Value("${goong.api.connect-timeout-ms:5000}")
            long connectTimeoutMs,

            @Value("${goong.api.read-timeout-ms:8000}")
            long readTimeoutMs
    ) {
        this.apiKey = apiKey;
        this.vehicle = vehicle;

        SimpleClientHttpRequestFactory factory =
                new SimpleClientHttpRequestFactory();

        factory.setConnectTimeout(
                Duration.ofMillis(connectTimeoutMs)
        );

        factory.setReadTimeout(
                Duration.ofMillis(readTimeoutMs)
        );

        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(factory)
                .build();
    }

    /**
     * Trả về khoảng cách theo mét, đúng thứ tự origins.
     *
     * Một origin không có tuyến đường hợp lệ -> null.
     */
    public List<Long> getDistances(
            List<OriginDTO> origins,
            Double destinationLatitude,
            Double destinationLongitude
    ) {
        if (origins == null || origins.isEmpty()) {
            return List.of();
        }

        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException(
                    "GOONG_API_KEY chưa được cấu hình"
            );
        }

        // Goong yêu cầu latitude,longitude.
        String originCoordinates = origins.stream()
                .map(item ->
                        item.latitude() + "," +
                        item.longitude()
                )
                .reduce((a, b) -> a + "|" + b)
                .orElseThrow();

        String destinationCoordinates =
                destinationLatitude + "," +
                destinationLongitude;

        JsonNode response = restClient.get()
                .uri(builder -> builder
                        .path("/v2/distancematrix")
                        .queryParam(
                                "origins",
                                originCoordinates
                        )
                        .queryParam(
                                "destinations",
                                destinationCoordinates
                        )
                        .queryParam(
                                "vehicle",
                                vehicle
                        )
                        .queryParam(
                                "api_key",
                                apiKey
                        )
                        .build()
                )
                .retrieve()
                .body(JsonNode.class);

        if (response == null) {
            throw new IllegalStateException(
                    "Goong không trả dữ liệu"
            );
        }

        String status = response.path("status").asText("");

        if (!status.isBlank() &&
                !"OK".equalsIgnoreCase(status)) {
            throw new IllegalStateException(
                    "Goong Distance Matrix lỗi: " + status
            );
        }

        JsonNode rows = response.path("rows");

        if (!rows.isArray() ||
                rows.size() != origins.size()) {
            throw new IllegalStateException(
                    "Số hàng Distance Matrix không hợp lệ"
            );
        }

        List<Long> distances =
                new ArrayList<>(origins.size());

        for (JsonNode row : rows) {
            JsonNode elements = row.path("elements");

            if (!elements.isArray() ||
                    elements.size() != 1) {
                distances.add(null);
                continue;
            }

            JsonNode element = elements.get(0);

            if (!"OK".equalsIgnoreCase(
                    element.path("status").asText("")
            )) {
                distances.add(null);
                continue;
            }

            JsonNode value = element
                    .path("distance")
                    .path("value");

            if (!value.isNumber() ||
                    !value.canConvertToLong() ||
                    value.longValue() < 0) {
                distances.add(null);
                continue;
            }

            distances.add(value.longValue());
        }

        return distances;
    }
}
