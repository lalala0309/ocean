package com.recommendation_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.recommendation_service.dto.FavoriteRecommendationDTO;

@FeignClient(name = "FAVORITE-SERVICE")
public interface FavoriteServiceClient {

    @GetMapping(
            "/api/favorites/internal/recommendation/{authId}"
    )
    List<FavoriteRecommendationDTO>
            getFavoriteServicesForRecommendation(
                    @PathVariable("authId") Long authId
            );
}