package com.chatbot_service.client;

import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import com.chatbot_service.dto.AvailableServiceDTO;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class ServiceClient {

    private final WebClient.Builder webClientBuilder;

    @Value("${services.service-service-url}")
    private String serviceServiceUrl;

    private static final Duration REQUEST_TIMEOUT =
            Duration.ofSeconds(10);

    /**
     * Tìm package theo keyword.
     */
    public Object searchServices(String keyword) {
        String safeKeyword =
                keyword == null ? "" : keyword.trim();

        return webClientBuilder.build()
                .get()
                .uri(
                        serviceServiceUrl
                                + "/api/services/public-search/packages"
                                + "?keyword={keyword}",
                        safeKeyword
                )
                .retrieve()
                .bodyToMono(Object.class)
                .timeout(REQUEST_TIMEOUT)
                .block();
    }

    public Object searchPublicPackages(String keyword) {
        return searchServices(keyword);
    }

    public Object getActiveCategories() {
        return webClientBuilder.build()
                .get()
                .uri(
                        serviceServiceUrl
                                + "/api/services/public-search/categories"
                )
                .retrieve()
                .bodyToMono(Object.class)
                .timeout(REQUEST_TIMEOUT)
                .block();
    }

    public Object getPackagesByProviderId(Long providerId) {
        return webClientBuilder.build()
                .get()
                .uri(
                        serviceServiceUrl
                                + "/api/services/public-search/packages"
                                + "/by-providers"
                                + "?providerIds={providerId}",
                        providerId
                )
                .retrieve()
                .bodyToMono(Object.class)
                .timeout(REQUEST_TIMEOUT)
                .block();
    }

    /**
         * Lấy package của một provider nhưng chỉ giữ package
         * thuộc đúng service đang được tư vấn.
         */
        public List<Map<String, Object>>
        getPackagesByProviderIdAndServiceId(
                Long providerId,
                Long serviceId
        ) {
        if (providerId == null || serviceId == null) {
                log.warn(
                        "Không thể lấy package vì providerId={} hoặc serviceId={} bị null",
                        providerId,
                        serviceId
                );

                return List.of();
        }

        Object packagesResult =
                getPackagesByProviderId(
                        providerId
                );

        if (!(packagesResult instanceof List<?> packages)) {
                log.warn(
                        "API package theo provider không trả về List. "
                                + "providerId={}, dữ liệu={}",
                        providerId,
                        packagesResult
                );

                return List.of();
        }

        List<Map<String, Object>> result =
                new ArrayList<>();

        for (Object item : packages) {
                if (!(item instanceof Map<?, ?> rawMap)) {
                continue;
                }

                Long itemServiceId =
                        toLong(
                                rawMap.get("serviceId")
                        );

                if (!serviceId.equals(itemServiceId)) {
                continue;
                }

                Map<String, Object> packageMap =
                        new LinkedHashMap<>();

                rawMap.forEach((key, value) -> {
                if (key != null) {
                        packageMap.put(
                                key.toString(),
                                value
                        );
                }
                });

                result.add(packageMap);
        }

        log.info(
                "Đã lọc package theo providerId={} và serviceId={}. "
                        + "Số package phù hợp={}",
                providerId,
                serviceId,
                result.size()
        );

        return result;
        }

    /**
     * Lấy toàn bộ service thật từ database thông qua package API.
     *
     * Vì mỗi service có thể có nhiều package nên kết quả được gom
     * theo serviceId để không bị trùng.
     *
     * Không lấy field "name" vì field đó là tên package
     * như "Gói thường", "Gói VIP".
     */
        public List<AvailableServiceDTO> getAvailableServices() {
        Object packagesResult =
                searchPublicPackages("");

        log.info(
                "RAW PACKAGES RESULT: {}",
                packagesResult
        );

        if (!(packagesResult instanceof List<?> packages)) {
                log.warn(
                        "API packages không trả về List. "
                                + "Kiểu dữ liệu: {}, dữ liệu: {}",
                        packagesResult == null
                                ? "null"
                                : packagesResult
                                        .getClass()
                                        .getName(),
                        packagesResult
                );

                return List.of();
        }

    // Phần còn lại giữ nguyên

        Map<Long, AvailableServiceDTO> uniqueServices =
                new LinkedHashMap<>();

        for (Object item : packages) {
            if (!(item instanceof Map<?, ?> map)) {
                continue;
            }

            Long serviceId =
                    toLong(map.get("serviceId"));

            String serviceName =
                    toStringValue(map.get("serviceName"));

            if (serviceId == null
                    || serviceName == null
                    || serviceName.isBlank()) {
                continue;
            }

            AvailableServiceDTO service =
                    AvailableServiceDTO.builder()
                            .serviceId(serviceId)
                            .serviceName(serviceName)
                            .serviceDescription(
                                    toStringValue(
                                            map.get(
                                                    "serviceDescription"
                                            )
                                    )
                            )
                            .categoryId(
                                    toLong(
                                            map.get("categoryId")
                                    )
                            )
                            .categoryName(
                                    toStringValue(
                                            map.get("categoryName")
                                    )
                            )
                            .parentCategoryId(
                                    toLong(
                                            map.get(
                                                    "parentCategoryId"
                                            )
                                    )
                            )
                            .parentCategoryName(
                                    toStringValue(
                                            map.get(
                                                    "parentCategoryName"
                                            )
                                    )
                            )
                            .build();

            uniqueServices.putIfAbsent(
                    serviceId,
                    service
            );
        }

        return new ArrayList<>(
                uniqueServices.values()
        );
    }

    /**
     * Lấy package chính xác theo serviceId.
     *
     * Hiện endpoint packages trả tất cả package khi keyword rỗng,
     * chatbot-service lọc bằng serviceId thật.
     *
     * Đây không phải gán cứng:
     * - package vẫn lấy từ database;
     * - serviceId được xác thực;
     * - tên dịch vụ thay đổi không ảnh hưởng.
     */
    public List<Map<String, Object>> getPackagesByServiceId(
            Long serviceId
    ) {
        if (serviceId == null) {
            return List.of();
        }

        Object packagesResult = searchPublicPackages("");

        if (!(packagesResult instanceof List<?> packages)) {
            return List.of();
        }

        List<Map<String, Object>> result =
                new ArrayList<>();

        for (Object item : packages) {
            if (!(item instanceof Map<?, ?> rawMap)) {
                continue;
            }

            Long itemServiceId =
                    toLong(rawMap.get("serviceId"));

            if (!serviceId.equals(itemServiceId)) {
                continue;
            }

            Map<String, Object> packageMap =
                    new LinkedHashMap<>();

            rawMap.forEach((key, value) -> {
                if (key != null) {
                    packageMap.put(
                            key.toString(),
                            value
                    );
                }
            });

            result.add(packageMap);
        }

        log.info(
                "Đã lấy {} package thật cho serviceId={}",
                result.size(),
                serviceId
        );

        return result;
    }

    /**
     * Xác thực serviceId có đang tồn tại và active trong dữ liệu public.
     */
    public AvailableServiceDTO findAvailableServiceById(
            Long serviceId
    ) {
        if (serviceId == null) {
            return null;
        }

        return getAvailableServices()
                .stream()
                .filter(service ->
                        serviceId.equals(
                                service.getServiceId()
                        )
                )
                .findFirst()
                .orElse(null);
    }

    private Long toLong(Object value) {
        if (value == null) {
            return null;
        }

        if (value instanceof Number number) {
            return number.longValue();
        }

        try {
            return Long.parseLong(
                    value.toString()
            );
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private String toStringValue(Object value) {
        if (value == null) {
            return null;
        }

        String text =
                value.toString().trim();

        return text.isBlank()
                ? null
                : text;
    }
}