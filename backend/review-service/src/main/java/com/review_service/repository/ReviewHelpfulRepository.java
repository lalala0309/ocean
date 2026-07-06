package com.review_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.review_service.entity.ReviewHelpful;

public interface ReviewHelpfulRepository extends JpaRepository<ReviewHelpful, Long> {

    boolean existsByReviewReviewIdAndUserId(Long reviewId, Long userId);

    void deleteByReviewReviewIdAndUserId(Long reviewId, Long userId);
}
