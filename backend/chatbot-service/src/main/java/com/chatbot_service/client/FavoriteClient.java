package com.chatbot_service.client;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

@Component
@RequiredArgsConstructor
public class FavoriteClient {

    private final WebClient.Builder webClientBuilder;

    @Value("${services.favorite-service-url}")
    private String favoriteServiceUrl;

    public Object getFavorites(Long userId) {
        return webClientBuilder.build()
                .get()
                .uri(favoriteServiceUrl + "/api/favorites/my")
                .header("X-User-Id", String.valueOf(userId))
                .retrieve()
                .bodyToMono(Object.class)
                .block();
    }
}