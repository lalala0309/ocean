package com.review_service.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.review_service.entity.ReviewHelpful;

public interface ReviewHelpfulRepository
        extends JpaRepository<ReviewHelpful, Long> {

    boolean existsByReviewReviewIdAndUserId(
            Long reviewId,
            Long userId
    );

    void deleteByReviewReviewIdAndUserId(
            Long reviewId,
            Long userId
    );

    @Query("""
            SELECT h.review.reviewId
            FROM ReviewHelpful h
            WHERE h.userId = :userId
              AND h.review.reviewId IN :reviewIds
            """)
    List<Long> findHelpfulReviewIds(
            @Param("userId")
            Long userId,

            @Param("reviewIds")
            List<Long> reviewIds
    );
}