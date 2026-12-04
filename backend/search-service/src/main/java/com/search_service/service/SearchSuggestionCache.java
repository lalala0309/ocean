package com.search_service.service;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.util.StringUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;

import com.search_service.client.ProviderClient;
import com.search_service.client.ServiceClient;
import com.search_service.dto.external.ProviderSearchSuggestionDTO;
import com.search_service.dto.external.ServiceSearchSuggestionDTO;

@Service
public class SearchSuggestionCache {
        private static final Pattern DIACRITICS_PATTERN =
        Pattern.compile("\\p{M}+");

        private static final Pattern WHITESPACE_PATTERN =
        Pattern.compile("\\s+");

    private static final String CACHE_KEY =
            "search-suggestions";

    private final ServiceClient serviceClient;

    private final ProviderClient providerClient;

    private final boolean cacheEnabled;

    private final Cache<String, List<SuggestionSource>>
            cache;

    // =========================================================
    // CONSTRUCTOR
    // =========================================================

    public SearchSuggestionCache(

            ServiceClient serviceClient,

            ProviderClient providerClient,

            @Value(
                    "${app.search.suggestions.cache-enabled:true}"
            )
            boolean cacheEnabled,

            @Value(
                    "${app.search.suggestions.cache-ttl-seconds:60}"
            )
            long ttlSeconds

    ) {

        this.serviceClient = serviceClient;

        this.providerClient = providerClient;

        this.cacheEnabled = cacheEnabled;

        this.cache = Caffeine.newBuilder()

                .maximumSize(1)

                .expireAfterWrite(

                        Duration.ofSeconds(
                                Math.max(
                                        1L,
                                        ttlSeconds
                                )
                        )
                )

                .build();
    }

    // =========================================================
    // LẤY DỮ LIỆU GỢI Ý TỪ CACHE
    // =========================================================

    public List<SuggestionSource> getSources() {

        if (!cacheEnabled) {

            return loadSources();
        }

        return cache.get(

                CACHE_KEY,

                key -> loadSources()
        );
    }

    // =========================================================
    // TẢI DỮ LIỆU GỢI Ý
    // =========================================================

    private List<SuggestionSource> loadSources() {

        // =====================================================
        // 1. LẤY DỮ LIỆU NHẸ TỪ SERVICE-SERVICE
        // =====================================================

        List<ServiceSearchSuggestionDTO> services =
                serviceClient.getSearchSuggestionSources();

        if (services == null || services.isEmpty()) {

            return List.of();
        }

        List<ServiceSearchSuggestionDTO> activeServices =
                services.stream()

                        .filter(Objects::nonNull)

                        .toList();

        // =====================================================
        // 2. LẤY PROVIDER ID KHÔNG TRÙNG LẶP
        // =====================================================

        List<Long> providerIds =
                activeServices.stream()

                        .map(
                                ServiceSearchSuggestionDTO::providerId
                        )

                        .filter(Objects::nonNull)

                        .distinct()

                        .toList();

        // =====================================================
        // 3. LẤY DỮ LIỆU NHẸ TỪ PROVIDER-SERVICE
        // =====================================================

        Map<Long, ProviderSearchSuggestionDTO> providers =
                loadProviderSources(providerIds);

        // =====================================================
        // 4. XÂY DỰNG DANH SÁCH GỢI Ý
        // =====================================================

        List<SuggestionSource> sources =
                new ArrayList<>();

        for (
                ServiceSearchSuggestionDTO service
                : activeServices
        ) {

            // Ưu tiên 0: tên dịch vụ.

            addSource(

                    sources,

                    service.name(),

                    0
            );

            // Ưu tiên 1: tên danh mục.

            addSource(

                    sources,

                    service.categoryName(),

                    1
            );

            // Ưu tiên 2: tên nhà cung cấp.

            Long providerId =
                    service.providerId();

            if (providerId == null) {

                continue;
            }

            ProviderSearchSuggestionDTO provider =
                    providers.get(providerId);

            if (provider != null) {

                addSource(

                        sources,

                        provider.shopName(),

                        2
                );
            }
        }

        return List.copyOf(sources);
    }

    // =========================================================
    // TẢI THÔNG TIN NHÀ CUNG CẤP
    // =========================================================

    private Map<Long, ProviderSearchSuggestionDTO>
    loadProviderSources(
            List<Long> providerIds
    ) {

        if (providerIds == null || providerIds.isEmpty()) {

            return Map.of();
        }

        List<ProviderSearchSuggestionDTO> providerList =
                providerClient.getSearchSuggestionSources(
                        providerIds
                );

        if (providerList == null || providerList.isEmpty()) {

            return Map.of();
        }

        return providerList.stream()

                .filter(Objects::nonNull)

                .filter(provider ->
                        provider.profileId() != null
                )

                .collect(Collectors.toMap(

                        ProviderSearchSuggestionDTO::profileId,

                        Function.identity(),

                        (first, second) -> first
                ));
    }

    // =========================================================
    // THÊM NGUỒN GỢI Ý
    // =========================================================

        private void addSource(
                List<SuggestionSource> sources,
                String name,
                int priority
        ) {

        if (name == null || name.isBlank()) {
                return;
        }

        String trimmedName = name.trim();

        sources.add(
                new SuggestionSource(
                        trimmedName,
                        normalizeSearchText(trimmedName),
                        priority
                )
        );
        }

    // =========================================================
    // XÓA CACHE
    // =========================================================

    public void invalidate() {

        cache.invalidateAll();
    }

    // =========================================================
    // IMMUTABLE SUGGESTION SOURCE
    // =========================================================

        public record SuggestionSource(
                String name,
                String normalizedName,
                int priority
        ) {
        }

    private String normalizeSearchText(String text) {

        if (!StringUtils.hasText(text)) {
                return "";
        }

        String normalized = Normalizer.normalize(
                text.trim().toLowerCase(Locale.ROOT),
                Normalizer.Form.NFD
        );

        normalized = DIACRITICS_PATTERN
                .matcher(normalized)
                .replaceAll("");

        normalized = normalized.replace('đ', 'd');

        return WHITESPACE_PATTERN
                .matcher(normalized)
                .replaceAll(" ")
                .trim();
        }
}