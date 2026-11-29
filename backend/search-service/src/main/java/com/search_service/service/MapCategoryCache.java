package com.search_service.service;

import java.time.Duration;
import java.util.Objects;
import java.util.function.Supplier;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;

@Component
public class MapCategoryCache {

    private static final String CACHE_KEY =
            "map-active-categories";

    private final boolean cacheEnabled;

    private final Cache<String, Object> cache;

    public MapCategoryCache(

            @Value(
                    "${app.search.map-categories.cache-enabled:true}"
            )
            boolean cacheEnabled,

            @Value(
                    "${app.search.map-categories.cache-ttl-seconds:60}"
            )
            long cacheTtlSeconds
    ) {

        this.cacheEnabled = cacheEnabled;

        this.cache = Caffeine.newBuilder()
                .maximumSize(1)
                .expireAfterWrite(
                        Duration.ofSeconds(
                                Math.max(
                                        1L,
                                        cacheTtlSeconds
                                )
                        )
                )
                .build();
    }

    // =====================================================
    // LOAD ACTIVE CATEGORIES
    // =====================================================

    @SuppressWarnings("unchecked")
    public <T> T getCategories(
            Supplier<T> loader
    ) {

        Objects.requireNonNull(
                loader,
                "Category loader must not be null"
        );

        if (!cacheEnabled) {

            return loader.get();
        }

        return (T) cache.get(
                CACHE_KEY,
                key -> loader.get()
        );
    }

    // =====================================================
    // INVALIDATE CACHE
    // =====================================================

    public void invalidate() {

        cache.invalidateAll();
    }
}