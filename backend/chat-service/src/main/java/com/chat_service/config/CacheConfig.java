package com.chat_service.config;

import java.time.Duration;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCache;
import org.springframework.cache.support.SimpleCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.github.benmanes.caffeine.cache.Caffeine;

@Configuration
@EnableCaching
public class CacheConfig {

    public static final String USER_INFO_CACHE = "chatUserInfo";

    public static final String PROVIDER_INFO_CACHE = "chatProviderInfo";

    public static final String EMPLOYEE_INFO_CACHE = "chatEmployeeInfo";

    @Value("${chat.performance.cache.maximum-size}")
    private long maximumSize;

    @Value("${chat.performance.cache.user-ttl-seconds}")
    private long userTtlSeconds;

    @Value("${chat.performance.cache.provider-ttl-seconds}")
    private long providerTtlSeconds;

    @Value("${chat.performance.cache.employee-ttl-seconds}")
    private long employeeTtlSeconds;

    @Bean
    public CacheManager cacheManager() {

        SimpleCacheManager cacheManager = new SimpleCacheManager();

        cacheManager.setCaches(List.of(

                buildCache(
                        USER_INFO_CACHE,
                        userTtlSeconds),

                buildCache(
                        PROVIDER_INFO_CACHE,
                        providerTtlSeconds),

                buildCache(
                        EMPLOYEE_INFO_CACHE,
                        employeeTtlSeconds)));

        return cacheManager;
    }

    private CaffeineCache buildCache(
            String cacheName,
            long ttlSeconds) {

        return new CaffeineCache(
                cacheName,

                Caffeine.newBuilder()
                        .maximumSize(maximumSize)
                        .expireAfterWrite(
                                Duration.ofSeconds(ttlSeconds))
                        .recordStats()
                        .build(),

                false);
    }
}
