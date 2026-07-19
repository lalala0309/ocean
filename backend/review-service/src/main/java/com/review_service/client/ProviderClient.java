package com.review_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.review_service.dto.client.ProviderReviewCreatedRequest;

@FeignClient(name = "PROVIDER-SERVICE")
public interface ProviderClient {

    @PostMapping("/api/providers/internal/statistics/review-created")
    void recordReviewCreated(
            @RequestBody ProviderReviewCreatedRequest request);
}
