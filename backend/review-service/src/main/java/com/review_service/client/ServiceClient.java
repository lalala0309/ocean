package com.review_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.review_service.dto.client.ReviewCreatedStatisticsRequest;

@FeignClient(name = "SERVICE-SERVICE")
public interface ServiceClient {

    @PostMapping("/api/services/internal/statistics/review-created")
    void recordReviewCreated(
            @RequestBody ReviewCreatedStatisticsRequest request);
}
