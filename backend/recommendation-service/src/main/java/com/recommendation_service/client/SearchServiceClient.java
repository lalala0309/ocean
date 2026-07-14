package com.recommendation_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.recommendation_service.dto.SearchRecommendationDTO;

@FeignClient(name = "SEARCH-SERVICE")
public interface SearchServiceClient {

    @GetMapping(
            "/api/search/internal/recommendation/{userId}"
    )
    List<SearchRecommendationDTO>
            getSearchHistoryForRecommendation(
                    @PathVariable("userId") Long userId
            );
}