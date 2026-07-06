package com.chatbot_service.client;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.Map;

@Component
@RequiredArgsConstructor
public class SearchClient {

    private final WebClient.Builder webClientBuilder;

    @Value("${services.search-service-url}")
    private String searchServiceUrl;

    public Object searchMapProviders(Map<String, Object> body) {
        try {
            return webClientBuilder.build()
                    .post()
                    .uri(searchServiceUrl + "/api/search/map-providers")
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(Object.class)
                    .block();
                    

        } catch (Exception e) {
            return Map.of(
                    "message", "Không thể tìm nhà cung cấp gần bạn lúc này.",
                    "error", e.getMessage()
            );
        }
    }
}