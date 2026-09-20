package com.service_service.client;

import com.service_service.dto.InteractionSignalRequestDTO;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "RECOMMENDATION-SERVICE")
public interface RecommendationClient {

    @PostMapping("/api/recommendations/internal/interactions")
    String sendInteraction(
            @RequestBody InteractionSignalRequestDTO request
    );
}