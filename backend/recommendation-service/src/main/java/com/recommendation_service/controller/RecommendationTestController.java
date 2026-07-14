package com.recommendation_service.controller;

import com.recommendation_service.dto.PersonalizedRecommendationPageDTO;
import com.recommendation_service.dto.RecommendationItemDTO;
import com.recommendation_service.dto.RecommendationResponseDTO;
import com.recommendation_service.dto.InteractionSignalRequestDTO;

import com.recommendation_service.service.RecommendationService;
import com.recommendation_service.service.RetrainManager;

import lombok.RequiredArgsConstructor;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class RecommendationTestController {

    private final RecommendationService recommendationService;
    private final RetrainManager retrainManager;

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

        /*
        * API gợi ý các dịch vụ tương tự có phân trang.
        *
        * Ví dụ:
        * GET /api/recommendations/services/10?page=0&size=6
        */
    @GetMapping("/api/recommendations/services/{serviceId}")
    public List<RecommendationResponseDTO> recommendSimilarServices(
        @PathVariable Integer serviceId,

        @RequestParam(defaultValue = "0")
        int page,

        @RequestParam(defaultValue = "6")
        int size
    ) {
        return recommendationService.recommendSimilarServices(
                serviceId,
                page,
                size
        );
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

    @PostMapping("/api/recommendations/retrain/interactions")
    public String addPendingInteractions(
            @RequestParam(defaultValue = "1")
            int count
    ) {
        retrainManager.markInteractions(count);

        return "Added " + count
                + " interactions. Pending = "
                + retrainManager.getPendingInteractions();
    }

    @GetMapping("/api/recommendations/retrain/status")
    public String getRetrainStatus() {
        return "training=" + retrainManager.isTraining()
                + ", pendingInteractions="
                + retrainManager.getPendingInteractions()
                + ", lastTrainingTime="
                + retrainManager.getLastTrainingTime()
                + ", shouldRetrain="
                + retrainManager.shouldRetrain();
    }

    @PostMapping("/api/recommendations/retrain/check")
    public String checkAndRetrain() {
        retrainManager.checkAndRetrain();

        return "Retrain check completed. Pending = "
                + retrainManager.getPendingInteractions();
    }

    @PostMapping("/api/recommendations/internal/interactions")
    public String receiveInteractionSignal(
            @RequestBody InteractionSignalRequestDTO request
    ) {
        if (request == null) {
            throw new IllegalArgumentException(
                    "Interaction request không được để trống"
            );
        }

        int count = request.getCount() == null
                ? 1
                : request.getCount();

        if (count <= 0) {
            throw new IllegalArgumentException(
                    "Interaction count phải lớn hơn 0"
            );
        }

        retrainManager.markInteractions(count);

        String source = request.getSource() == null
                ? "UNKNOWN"
                : request.getSource().trim().toUpperCase();

        return "Interaction received"
                + ", source=" + source
                + ", count=" + count
                + ", pending="
                + retrainManager.getPendingInteractions();
    }
}