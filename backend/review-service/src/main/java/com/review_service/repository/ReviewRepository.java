package com.review_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.review_service.entity.Review;
import com.review_service.enums.ModerationStatus;
import com.review_service.enums.ReviewStatus;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    Optional<Review> findByBookingId(Long bookingId);

    boolean existsByBookingId(Long bookingId);

    List<Review> findByUserId(Long userId);

    List<Review> findByProviderId(Long providerId);

    List<Review> findByServiceId(Long serviceId);

    List<Review> findByProviderIdAndStatus(
            Long providerId,
            ReviewStatus status);

    List<Review> findByModerationStatus(
            ModerationStatus moderationStatus);

    List<Review> findByServiceIdAndStatusOrderByCreatedAtDesc(
            Long serviceId,
            ReviewStatus status);

    List<Review> findByBookingIdInAndStatusOrderByCreatedAtDesc(
            List<Long> bookingIds,
            ReviewStatus status);

        // =====================================================
        // COUNT CUSTOMER REVIEWS
        // =====================================================

        long countByUserIdAndStatusAndModerationStatus(
                Long userId,
                ReviewStatus status,
                ModerationStatus moderationStatus
        );

}
