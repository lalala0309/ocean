package com.booking_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.booking_service.dto.InteractionSignalRequestDTO;

@FeignClient(
        name = "RECOMMENDATION-SERVICE"
)
public interface RecommendationClient {

    @PostMapping("/api/recommendations/internal/interactions")
    String sendInteraction(
            @RequestBody InteractionSignalRequestDTO request
    );

}