package com.review_service.repository;

import com.review_service.entity.ReviewAiScore;
import com.review_service.enums.AiDecision;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ReviewAiScoreRepository
        extends JpaRepository<ReviewAiScore, Long> {

    Optional<ReviewAiScore> findByReviewReviewId(Long reviewId);

    Optional<ReviewAiScore> findByModerationLogId(Long moderationLogId);

    List<ReviewAiScore> findByAiDecision(AiDecision aiDecision);

    List<ReviewAiScore> findByIsSafe(Boolean isSafe);
}
