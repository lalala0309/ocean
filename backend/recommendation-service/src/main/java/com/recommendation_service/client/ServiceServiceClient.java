package com.recommendation_service.client;

import com.recommendation_service.dto.ServiceRecommendationDTO;

import org.springframework.cloud.openfeign.FeignClient;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.List;

@FeignClient(
        name = "service-service-client",
        url = "${ocean.service-service.base-url}"
)
public interface ServiceServiceClient {

    @GetMapping("/api/services/internal/recommendations")
    List<ServiceRecommendationDTO> getServicesForRecommendation();

    @PostMapping("/api/services/internal/recommendations/by-ids")
    List<ServiceRecommendationDTO> getServicesForRecommendationByIds(
            @RequestBody List<Long> serviceIds
    );
}