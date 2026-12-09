package com.api_gateway.config;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsWebFilter;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;

@Configuration
public class GatewayCorsConfig {

    @Value("${CORS_ALLOWED_ORIGIN_PATTERNS:" +
            "http://localhost:[*]," +
            "http://127.0.0.1:[*]," +
            "http://192.168.*.*:[*]," +
            "http://172.20.10.*:[*]," +
            "http://10.*.*.*:[*]}")
    private String allowedOriginPatterns;

    @Bean
    public CorsWebFilter corsWebFilter() {

        CorsConfiguration config = new CorsConfiguration();

        List<String> origins = Arrays.stream(
                allowedOriginPatterns.split(","))
                .map(String::trim)
                .filter(value -> !value.isBlank())
                .toList();

        config.setAllowedOriginPatterns(origins);

        config.setAllowedMethods(
                List.of(
                        "GET",
                        "POST",
                        "PUT",
                        "PATCH",
                        "DELETE",
                        "OPTIONS",
                        "HEAD"));

        config.setAllowedHeaders(List.of("*"));

        config.setExposedHeaders(
                List.of(
                        "Authorization",
                        "Content-Type",
                        "Content-Disposition"));

        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", config);

        return new CorsWebFilter(source);
    }
}