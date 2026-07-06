package com.chatbot_service.client;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

@Component
@RequiredArgsConstructor
public class ProviderClient {

    private final WebClient.Builder webClientBuilder;

    @Value("${services.provider-service-url}")
    private String providerServiceUrl;

    public Object getActiveProviders() {
        return webClientBuilder.build()
                .get()
                .uri(providerServiceUrl + "/api/providers/public-search/active")
                .retrieve()
                .bodyToMono(Object.class)
                .block();
    }

    public Object getActiveProvidersByCategoryId(Long serviceCategoryId) {
        return webClientBuilder.build()
                .get()
                .uri(
                        providerServiceUrl + "/api/providers/public-search/active?serviceCategoryId={serviceCategoryId}",
                        serviceCategoryId
                )
                .retrieve()
                .bodyToMono(Object.class)
                .block();
    }
}