package com.recommendation_service.client;

import com.recommendation_service.dto.TrainRequestDTO;
import com.recommendation_service.dto.RecommendRequestDTO;
import com.recommendation_service.dto.RecommendationItemDTO;
import com.recommendation_service.dto.PersonalizedRecommendRequestDTO;
import com.recommendation_service.dto.AIModelStatusDTO;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;

@FeignClient(
        name = "ai-recommendation-client",
        url = "${ai.recommendation.base-url}"
)
public interface AIRecommendationClient {

    @GetMapping("/ai/recommendations/health")
    String health();

    @PostMapping("/ai/recommendations/train")
    String train(@RequestBody TrainRequestDTO request);

    @PostMapping("/ai/recommendations/services/{service_id}/similar")
    List<RecommendationItemDTO> recommendSimilarServices(
            @PathVariable("service_id") Integer serviceId,
            @RequestBody RecommendRequestDTO request
    );

    @PostMapping("/ai/recommendations/users/{user_id}")
    List<RecommendationItemDTO> recommendForUser(
            @PathVariable("user_id") Integer userId,
            @RequestBody PersonalizedRecommendRequestDTO request
    );

    @GetMapping("/ai/recommendations/model/status")
    AIModelStatusDTO getModelStatus();
}