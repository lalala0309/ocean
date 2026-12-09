
package com.search_service.service;

import java.text.Normalizer;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import com.github.benmanes.caffeine.cache.Caffeine;
import com.github.benmanes.caffeine.cache.LoadingCache;

import com.search_service.client.ProviderClient;
import com.search_service.client.ServiceClient;
import com.search_service.dto.external.ProviderSearchSuggestionDTO;
import com.search_service.dto.external.ServiceSearchSuggestionDTO;

import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;

@Slf4j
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

    private final ExecutorService refreshExecutor;

        private final LoadingCache<String, SearchSourceSnapshot>
                cache;

    // =========================================================
    // CONSTRUCTOR
    // =========================================================

    public SearchSuggestionCache(
            ServiceClient serviceClient,
            ProviderClient providerClient,

            @Value("${app.search.suggestions.cache-enabled:true}")
            boolean cacheEnabled,

            @Value("${app.search.suggestions.cache-ttl-seconds:300}")
            long ttlSeconds
    ) {

        this.serviceClient = serviceClient;
        this.providerClient = providerClient;
        this.cacheEnabled = cacheEnabled;

        this.refreshExecutor =
                Executors.newSingleThreadExecutor(task -> {

                    Thread thread = new Thread(
                            task,
                            "search-suggestion-refresh"
                    );

                    thread.setDaemon(true);

                    return thread;
                });

        long refreshSeconds =
                Math.max(1L, ttlSeconds);

        this.cache = Caffeine.newBuilder()

                .maximumSize(1)

                // Làm mới bất đồng bộ khi cache đến hạn.
                // Vẫn trả dữ liệu cũ trong lúc cập nhật.

                .refreshAfterWrite(
                        Duration.ofSeconds(refreshSeconds)
                )

                // Giới hạn thời gian sử dụng dữ liệu cũ.

                .expireAfterWrite(
                        Duration.ofSeconds(
                                Math.max(
                                        1800L,
                                        refreshSeconds * 3
                                )
                        )
                )

                .executor(refreshExecutor)

                .recordStats()

                .build(key -> loadSources());
    }

    // =========================================================
    // KHỞI TẠO CACHE KHI APPLICATION SẴN SÀNG
    // =========================================================

    @EventListener(ApplicationReadyEvent.class)
    public void warmUp() {

        if (!cacheEnabled) {
            return;
        }

        refreshExecutor.execute(() -> {

            try {

                long startedAt = System.nanoTime();

                List<SuggestionSource> sources =
                        cache.get(CACHE_KEY).suggestions();

                log.info(
                        "Search suggestion cache initialized. "
                                + "sources={}, elapsedMs={}",
                        sources.size(),
                        (System.nanoTime() - startedAt)
                                / 1_000_000
                );

            } catch (Exception exception) {

                log.warn(
                        "Cannot initialize search suggestion cache: {}",
                        exception.getMessage()
                );
            }
        });
    }

    // =========================================================
    // LẤY NGUỒN GỢI Ý
    // =========================================================

        public List<SuggestionSource> getSources() {

        return getSnapshot().suggestions();
        }

        public SearchSourceSnapshot getSnapshot() {

        if (!cacheEnabled) {
                return loadSources();
        }

        return cache.get(CACHE_KEY);
        }

    // =========================================================
    // TẢI DỮ LIỆU GỢI Ý
    // =========================================================

    private SearchSourceSnapshot loadSources() {

        long startedAt = System.nanoTime();

        // =====================================================
        // 1. LẤY DỮ LIỆU NHẸ TỪ SERVICE-SERVICE
        // =====================================================

        List<ServiceSearchSuggestionDTO> services =
                serviceClient.getSearchSuggestionSources();

        long serviceLoadedAt = System.nanoTime();

                if (services == null || services.isEmpty()) {
                return SearchSourceSnapshot.empty();
                }

        List<ServiceSearchSuggestionDTO> activeServices =
                services.stream()
                        .filter(Objects::nonNull)
                        .toList();

        // =====================================================
        // 2. LẤY DANH SÁCH PROVIDER ID KHÔNG TRÙNG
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
        // 3. LẤY DỮ LIỆU TỪ PROVIDER-SERVICE
        // =====================================================

        Map<Long, ProviderSearchSuggestionDTO> providers =
                loadProviderSources(providerIds);

        long providerLoadedAt = System.nanoTime();

        // =====================================================
        // 4. XÂY DỰNG NGUỒN GỢI Ý KHÔNG TRÙNG LẶP
        // =====================================================

        Map<String, SuggestionSource> sources =
                new LinkedHashMap<>();

        for (ServiceSearchSuggestionDTO service
                : activeServices) {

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
            // Chỉ thêm provider đã vượt qua kiểm tra
            // tài khoản ở Provider Service.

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

        List<SuggestionSource> result =
                List.copyOf(sources.values());

        log.info(
                "Search suggestion cache loaded. "
                        + "services={}, providers={}, sources={}, "
                        + "serviceMs={}, providerMs={}, totalMs={}",

                activeServices.size(),

                providers.size(),

                result.size(),

                (serviceLoadedAt - startedAt)
                        / 1_000_000,

                (providerLoadedAt - serviceLoadedAt)
                        / 1_000_000,

                (System.nanoTime() - startedAt)
                        / 1_000_000
        );

        return new SearchSourceSnapshot(
                List.copyOf(activeServices),
                Map.copyOf(providers),
                result
        );
    }

    // =========================================================
    // TẢI THÔNG TIN NHÀ CUNG CẤP
    // =========================================================

    private Map<Long, ProviderSearchSuggestionDTO>
    loadProviderSources(List<Long> providerIds) {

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
    // THÊM NGUỒN GỢI Ý KHÔNG TRÙNG LẶP
    // =========================================================

    private void addSource(
            Map<String, SuggestionSource> sources,
            String name,
            int priority
    ) {

        if (!StringUtils.hasText(name)) {
            return;
        }

        String trimmedName = name.trim();

        String normalizedName =
                normalizeSearchText(trimmedName);

        if (normalizedName.isBlank()) {
            return;
        }

        SuggestionSource candidate =
                new SuggestionSource(
                        trimmedName,
                        normalizedName,
                        priority
                );

        // Nếu trùng tên sau khi chuẩn hóa,
        // giữ nguồn có mức ưu tiên cao hơn.

        sources.merge(

                normalizedName,

                candidate,

                (existing, incoming) ->
                        incoming.priority() < existing.priority()
                                ? incoming
                                : existing
        );
    }

    // =========================================================
    // XÓA CACHE
    // =========================================================

    public void invalidate() {

        cache.invalidateAll();

        log.debug(
                "Search suggestion cache invalidated"
        );
    }

    // =========================================================
    // CHUẨN HÓA TỪ KHÓA
    // =========================================================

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

    // =========================================================
    // GIẢI PHÓNG EXECUTOR
    // =========================================================

    @PreDestroy
    public void shutdown() {

        refreshExecutor.shutdownNow();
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

    public record SearchSourceSnapshot(

                List<ServiceSearchSuggestionDTO> services,

                Map<Long, ProviderSearchSuggestionDTO> providers,

                List<SuggestionSource> suggestions

        ) {

        public static SearchSourceSnapshot empty() {

                return new SearchSourceSnapshot(
                        List.of(),
                        Map.of(),
                        List.of()
                );
        }
        }
}
