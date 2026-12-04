package com.review_service.repository;

import com.review_service.entity.ReviewImage;
import com.review_service.enums.ModerationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReviewImageRepository
        extends JpaRepository<ReviewImage, Long> {

        List<ReviewImage> findByReviewReviewId(Long reviewId);

        List<ReviewImage> findByModerationStatus(
                ModerationStatus moderationStatus);

        List<ReviewImage> findByReviewReviewIdIn(
                List<Long> reviewIds
        );
}
