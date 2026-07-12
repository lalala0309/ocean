package com.recommendation_service.controller;

import com.recommendation_service.dto.PersonalizedRecommendationPageDTO;
import com.recommendation_service.dto.RecommendationItemDTO;
import com.recommendation_service.dto.RecommendationResponseDTO;
import com.recommendation_service.service.RecommendationService;

import lombok.RequiredArgsConstructor;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class RecommendationTestController {

    private final RecommendationService recommendationService;

    @PostMapping("/api/recommendations/train-sample")
    public String trainSample() {
        return recommendationService.trainSample();
    }

    @PostMapping("/api/recommendations/train-ocean")
    public String trainFromOceanData() {
        return recommendationService.trainFromOceanData();
    }

    @PostMapping("/api/recommendations/similar-sample")
    public List<RecommendationItemDTO> similarSample() {
        return recommendationService.similarSample();
    }

    @GetMapping("/api/recommendations/services/{serviceId}")
    public List<RecommendationResponseDTO> recommendSimilarServices(
            @PathVariable Integer serviceId
    ) {
        return recommendationService
                .recommendSimilarServices(serviceId);
    }

    /*
     * API Personalized chính thức.
     *
     * Ví dụ:
     * GET /api/recommendations/users/14?page=0&size=8
     */
    @GetMapping("/api/recommendations/users/{userId}")
    public PersonalizedRecommendationPageDTO recommendForUser(
            @PathVariable Long userId,

            @RequestParam(defaultValue = "0")
            int page,

            @RequestParam(defaultValue = "8")
            int size
    ) {
        return recommendationService.recommendForUser(
                userId,
                page,
                size
        );
    }

    /*
     * Giữ lại endpoint test trong thời gian phát triển.
     */
    @GetMapping("/api/recommendations/test/users/{userId}")
    public List<RecommendationItemDTO> testRecommendForUser(
            @PathVariable Long userId
    ) {
        return recommendationService.testRecommendForUser(userId);
    }
}