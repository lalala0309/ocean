package com.map_service.client;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Supplier;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.UriBuilder;

import com.fasterxml.jackson.databind.JsonNode;
import com.map_service.dto.AddressSuggestionDTO;
import com.map_service.dto.GeocodingLocationDTO;

@Component
public class GoongClient implements GeocodingClient {

    private final RestClient restClient;
    private final String apiKey;

    public GoongClient(

            @Value("${goong.api.base-url}")
            String baseUrl,

            @Value("${goong.api.key:}")
            String apiKey,

            @Value("${goong.api.connect-timeout-ms:5000}")
            long connectTimeoutMs,

            @Value("${goong.api.read-timeout-ms:8000}")
            long readTimeoutMs
    ) {

        this.apiKey = apiKey;

        SimpleClientHttpRequestFactory requestFactory =
                new SimpleClientHttpRequestFactory();

        requestFactory.setConnectTimeout(
                Duration.ofMillis(connectTimeoutMs)
        );

        requestFactory.setReadTimeout(
                Duration.ofMillis(readTimeoutMs)
        );

        this.restClient =
                RestClient.builder()
                        .baseUrl(baseUrl)
                        .requestFactory(requestFactory)
                        .build();
    }

    // =====================================================
    // AUTOCOMPLETE
    // =====================================================

    @Override
    public List<AddressSuggestionDTO> autocomplete(
            String input,
            Double latitude,
            Double longitude
    ) {

        validateApiKey();

        if (!StringUtils.hasText(input)) {
            return List.of();
        }

        validateOptionalCoordinates(
                latitude,
                longitude
        );

        JsonNode response =
                execute(() ->
                        restClient
                                .get()
                                .uri(uriBuilder ->
                                        buildAutocompleteUri(
                                                uriBuilder,
                                                input,
                                                latitude,
                                                longitude
                                        )
                                )
                                .retrieve()
                                .body(JsonNode.class)
                );

        JsonNode predictions =
                response.path("predictions");

        if (!predictions.isArray()) {
            return List.of();
        }

        List<AddressSuggestionDTO> result =
                new ArrayList<>();

        for (JsonNode prediction : predictions) {

            JsonNode structured =
                    prediction.path(
                            "structured_formatting"
                    );

            JsonNode compound =
                    prediction.path("compound");

            AddressSuggestionDTO dto =
                    AddressSuggestionDTO
                            .builder()
                            .placeId(
                                    text(
                                            prediction,
                                            "place_id"
                                    )
                            )
                            .description(
                                    text(
                                            prediction,
                                            "description"
                                    )
                            )
                            .mainText(
                                    text(
                                            structured,
                                            "main_text"
                                    )
                            )
                            .secondaryText(
                                    text(
                                            structured,
                                            "secondary_text"
                                    )
                            )
                            .commune(
                                    text(
                                            compound,
                                            "commune"
                                    )
                            )
                            .province(
                                    text(
                                            compound,
                                            "province"
                                    )
                            )
                            .distanceMeters(
                                    number(
                                            prediction,
                                            "distance_meters"
                                    )
                            )
                            .build();

            result.add(dto);
        }

        return result;
    }

    private java.net.URI buildAutocompleteUri(
            UriBuilder builder,
            String input,
            Double latitude,
            Double longitude
    ) {

        builder
                .path("/v2/place/autocomplete")
                .queryParam(
                        "input",
                        input.trim()
                )
                .queryParam(
                        "limit",
                        5
                )
                .queryParam(
                        "more_compound",
                        true
                )
                /*
                 * UI chỉ hiển thị địa giới mới.
                 */
                .queryParam(
                        "has_deprecated_administrative_unit",
                        false
                )
                .queryParam(
                        "api_key",
                        apiKey
                );

        /*
         * Nếu có GPS:
         * - location: ưu tiên khu vực quanh khách.
         * - origin: Goong trả distance_meters.
         */
        if (
                latitude != null &&
                longitude != null
        ) {

            String coordinate =
                    latitude + "," + longitude;

            builder.queryParam(
                    "location",
                    coordinate
            );

            builder.queryParam(
                    "origin",
                    coordinate
            );
        }

        return builder.build();
    }

    // =====================================================
    // PLACE DETAIL
    // =====================================================

    @Override
    public GeocodingLocationDTO getPlaceDetail(
            String placeId
    ) {

        validateApiKey();

        if (!StringUtils.hasText(placeId)) {

            throw new IllegalArgumentException(
                    "placeId không được để trống."
            );
        }

        JsonNode response =
                execute(() ->
                        restClient
                                .get()
                                .uri(uriBuilder ->
                                        uriBuilder
                                                .path(
                                                        "/v2/place/detail"
                                                )
                                                .queryParam(
                                                        "place_id",
                                                        placeId.trim()
                                                )
                                                /*
                                                 * Lấy thêm địa chỉ cũ
                                                 * để backend có thể
                                                 * đối chiếu khi cần.
                                                 */
                                                .queryParam(
                                                        "has_deprecated_administrative_unit",
                                                        true
                                                )
                                                .queryParam(
                                                        "api_key",
                                                        apiKey
                                                )
                                                .build()
                                )
                                .retrieve()
                                .body(JsonNode.class)
                );

        JsonNode result =
                response.path("result");

        if (
                result.isMissingNode() ||
                result.isNull() ||
                result.isEmpty()
        ) {

            throw new GeocodingClientException(
                    "Không tìm thấy địa điểm."
            );
        }

        return mapLocation(result);
    }

    // =====================================================
    // FORWARD GEOCODE
    // ADDRESS -> LAT/LNG
    // =====================================================

    @Override
    public GeocodingLocationDTO forwardGeocode(
            String address
    ) {

        validateApiKey();

        if (!StringUtils.hasText(address)) {

            throw new IllegalArgumentException(
                    "Địa chỉ không được để trống."
            );
        }

        JsonNode response =
                execute(() ->
                        restClient
                                .get()
                                .uri(uriBuilder ->
                                        uriBuilder
                                                .path(
                                                        "/v2/geocode"
                                                )
                                                .queryParam(
                                                        "address",
                                                        address.trim()
                                                )
                                                .queryParam(
                                                        "has_deprecated_administrative_unit",
                                                        true
                                                )
                                                .queryParam(
                                                        "api_key",
                                                        apiKey
                                                )
                                                .build()
                                )
                                .retrieve()
                                .body(JsonNode.class)
                );

        return firstGeocodeResult(
                response
        );
    }

    // =====================================================
    // REVERSE GEOCODE
    // LAT/LNG -> ADDRESS
    // =====================================================

    @Override
    public GeocodingLocationDTO reverseGeocode(
            Double latitude,
            Double longitude
    ) {

        validateApiKey();

        validateCoordinates(
                latitude,
                longitude
        );

        String latLng =
                latitude + "," + longitude;

        JsonNode response =
                execute(() ->
                        restClient
                                .get()
                                .uri(uriBuilder ->
                                        uriBuilder
                                                .path(
                                                        "/v2/geocode"
                                                )
                                                .queryParam(
                                                        "latlng",
                                                        latLng
                                                )
                                                .queryParam(
                                                        "limit",
                                                        1
                                                )
                                                /*
                                                 * Yêu cầu VNID nếu Goong
                                                 * có dữ liệu tương ứng.
                                                 * Hiện chưa ghi nó vào
                                                 * provinceCode của Ocean.
                                                 */
                                                .queryParam(
                                                        "has_vnid",
                                                        true
                                                )
                                                .queryParam(
                                                        "has_deprecated_administrative_unit",
                                                        true
                                                )
                                                .queryParam(
                                                        "api_key",
                                                        apiKey
                                                )
                                                .build()
                                )
                                .retrieve()
                                .body(JsonNode.class)
                );

        return firstGeocodeResult(
                response
        );
    }

    // =====================================================
    // FIRST RESULT
    // =====================================================

    private GeocodingLocationDTO firstGeocodeResult(
            JsonNode response
    ) {

        JsonNode results =
                response.path("results");

        if (
                !results.isArray() ||
                results.isEmpty()
        ) {

            throw new GeocodingClientException(
                    "Không tìm thấy vị trí phù hợp."
            );
        }

        return mapLocation(
                results.get(0)
        );
    }

    // =====================================================
    // JSON -> OCEAN DTO
    // =====================================================

    private GeocodingLocationDTO mapLocation(
            JsonNode node
    ) {

        JsonNode geometry =
                node.path("geometry");

        JsonNode location =
                geometry.path("location");

        JsonNode compound =
                node.path("compound");

        JsonNode deprecatedCompound =
                node.path(
                        "deprecated_compound"
                );

        Double latitude =
                number(
                        location,
                        "lat"
                );

        Double longitude =
                number(
                        location,
                        "lng"
                );

        if (
                latitude == null ||
                longitude == null
        ) {

            throw new GeocodingClientException(
                    "Kết quả Goong không có tọa độ hợp lệ."
            );
        }

        return GeocodingLocationDTO
                .builder()
                .placeId(
                        text(
                                node,
                                "place_id"
                        )
                )
                .name(
                        text(
                                node,
                                "name"
                        )
                )
                .address(
                        text(
                                node,
                                "address"
                        )
                )
                .formattedAddress(
                        text(
                                node,
                                "formatted_address"
                        )
                )
                .latitude(latitude)
                .longitude(longitude)
                .commune(
                        text(
                                compound,
                                "commune"
                        )
                )
                .province(
                        text(
                                compound,
                                "province"
                        )
                )
                .deprecatedAddress(
                        text(
                                node,
                                "deprecated_description"
                        )
                )
                .deprecatedCommune(
                        text(
                                deprecatedCompound,
                                "commune"
                        )
                )
                .deprecatedDistrict(
                        text(
                                deprecatedCompound,
                                "district"
                        )
                )
                .deprecatedProvince(
                        text(
                                deprecatedCompound,
                                "province"
                        )
                )
                .build();
    }

    // =====================================================
    // HTTP
    // =====================================================

    private JsonNode execute(
            Supplier<JsonNode> request
    ) {

        try {

            JsonNode response =
                    request.get();

            if (response == null) {

                throw new GeocodingClientException(
                        "Goong không trả về dữ liệu."
                );
            }

            validateStatus(response);

            return response;

        } catch (
                RestClientResponseException exception
        ) {

            throw new GeocodingClientException(
                    "Goong API trả lỗi HTTP " +
                            exception
                                    .getStatusCode()
                                    .value() +
                            ".",
                    exception
            );

        } catch (
                RestClientException exception
        ) {

            throw new GeocodingClientException(
                    "Không thể kết nối Goong API.",
                    exception
            );
        }
    }

    private void validateStatus(
            JsonNode response
    ) {

        String status =
                text(
                        response,
                        "status"
                );

        /*
         * Một vài response có thể
         * không chứa status.
         */
        if (
                status != null &&
                !"OK".equalsIgnoreCase(status)
        ) {

            throw new GeocodingClientException(
                    "Goong API trả trạng thái " +
                            status +
                            "."
            );
        }
    }

    // =====================================================
    // VALIDATE
    // =====================================================

    private void validateApiKey() {

        if (!StringUtils.hasText(apiKey)) {

            throw new GeocodingClientException(
                    "GOONG_API_KEY chưa được cấu hình."
            );
        }
    }

    private void validateOptionalCoordinates(
            Double latitude,
            Double longitude
    ) {

        if (
                latitude == null &&
                longitude == null
        ) {
            return;
        }

        validateCoordinates(
                latitude,
                longitude
        );
    }

    private void validateCoordinates(
            Double latitude,
            Double longitude
    ) {

        if (
                latitude == null ||
                longitude == null
        ) {

            throw new IllegalArgumentException(
                    "Latitude và longitude phải được truyền cùng nhau."
            );
        }

        if (
                latitude < -90 ||
                latitude > 90
        ) {

            throw new IllegalArgumentException(
                    "Latitude không hợp lệ."
            );
        }

        if (
                longitude < -180 ||
                longitude > 180
        ) {

            throw new IllegalArgumentException(
                    "Longitude không hợp lệ."
            );
        }
    }

    // =====================================================
    // JSON HELPERS
    // =====================================================

    private String text(
            JsonNode node,
            String field
    ) {

        if (
                node == null ||
                node.isMissingNode() ||
                node.isNull()
        ) {
            return null;
        }

        JsonNode value =
                node.get(field);

        if (
                value == null ||
                value.isNull()
        ) {
            return null;
        }

        String text =
                value.asText();

        return StringUtils.hasText(text)
                ? text
                : null;
    }

    private Double number(
            JsonNode node,
            String field
    ) {

        if (
                node == null ||
                node.isMissingNode() ||
                node.isNull()
        ) {
            return null;
        }

        JsonNode value =
                node.get(field);

        if (
                value == null ||
                value.isNull() ||
                !value.isNumber()
        ) {
            return null;
        }

        return value.asDouble();
    }
}