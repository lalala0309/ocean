package com.chatbot_service.client;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

@Component
@RequiredArgsConstructor
public class ServiceClient {

    private final WebClient.Builder webClientBuilder;

    @Value("${services.service-service-url}")
    private String serviceServiceUrl;

    public Object searchServices(String keyword) {
        String safeKeyword = keyword == null ? "" : keyword;

        return webClientBuilder.build()
                .get()
                .uri(serviceServiceUrl + "/api/services/public-search/packages?keyword={keyword}", safeKeyword)
                .retrieve()
                .bodyToMono(Object.class)
                .block();
    }

    public Object searchPublicPackages(String keyword) {
        String safeKeyword = keyword == null ? "" : keyword;

        return webClientBuilder.build()
                .get()
                .uri(serviceServiceUrl + "/api/services/public-search/packages?keyword={keyword}", safeKeyword)
                .retrieve()
                .bodyToMono(Object.class)
                .block();
    }
    public Object getActiveCategories() {
        return webClientBuilder.build()
                .get()
                .uri(serviceServiceUrl + "/api/services/public-search/categories")
                .retrieve()
                .bodyToMono(Object.class)
                .block();
    }
}