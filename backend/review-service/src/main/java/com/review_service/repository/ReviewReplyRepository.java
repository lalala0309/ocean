package com.review_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.review_service.entity.ReviewReply;
import com.review_service.enums.ModerationStatus;

public interface ReviewReplyRepository
        extends JpaRepository<ReviewReply, Long> {

    Optional<ReviewReply> findByReviewReviewId(Long reviewId);

    List<ReviewReply> findByProviderId(Long providerId);

    List<ReviewReply> findByModerationStatus(
            ModerationStatus moderationStatus);
}
