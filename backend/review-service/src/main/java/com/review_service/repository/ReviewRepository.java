package com.review_service.repository;
import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.Lock;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.review_service.entity.Review;
import com.review_service.enums.ModerationStatus;
import com.review_service.enums.ReviewStatus;
import com.review_service.dto.review.ReviewOwnershipDTO;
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

        @EntityGraph(attributePaths = {
                "reply",
                "aiScore"
        })
        List<Review> findByServiceIdAndStatusOrderByCreatedAtDesc(
                Long serviceId,
                ReviewStatus status
        );

        @EntityGraph(attributePaths = {
                "reply",
                "aiScore"
        })
        List<Review> findByBookingIdInAndStatusOrderByCreatedAtDesc(
                List<Long> bookingIds,
                ReviewStatus status
        );

        // =====================================================
        // COUNT CUSTOMER REVIEWS
        // =====================================================

        long countByUserIdAndStatusAndModerationStatus(
                Long userId,
                ReviewStatus status,
                ModerationStatus moderationStatus
        );

        @EntityGraph(attributePaths = {
                "reply",
                "aiScore"
        })
        @Query(
                value = """
                        SELECT r
                        FROM Review r
                        WHERE r.serviceId = :serviceId
                        AND r.status = :status
                        AND (
                                :rating IS NULL
                                OR r.rating = :rating
                        )
                        AND (
                                :packageId IS NULL
                                OR r.packageId = :packageId
                        )
                        AND (
                                :requireImages = false
                                OR EXISTS (
                                SELECT i.imageId
                                FROM ReviewImage i
                                WHERE i.review.reviewId = r.reviewId
                                )
                        )
                        ORDER BY r.createdAt DESC
                        """,
                countQuery = """
                        SELECT COUNT(r)
                        FROM Review r
                        WHERE r.serviceId = :serviceId
                        AND r.status = :status
                        AND (
                                :rating IS NULL
                                OR r.rating = :rating
                        )
                        AND (
                                :packageId IS NULL
                                OR r.packageId = :packageId
                        )
                        AND (
                                :requireImages = false
                                OR EXISTS (
                                SELECT i.imageId
                                FROM ReviewImage i
                                WHERE i.review.reviewId = r.reviewId
                                )
                        )
                        """
        )
        Page<Review> findAdminServiceReviews(
                @Param("serviceId")
                Long serviceId,

                @Param("status")
                ReviewStatus status,

                @Param("rating")
                Integer rating,

                @Param("packageId")
                Long packageId,

                @Param("requireImages")
                boolean requireImages,

                Pageable pageable
        );


        // =====================================================
        // REVIEW OWNERSHIP PROJECTION
        // =====================================================

        @Query("""
                SELECT new com.review_service.dto.review.ReviewOwnershipDTO(
                r.reviewId,
                r.userId
                )
                FROM Review r
                WHERE r.bookingId = :bookingId
                """)
        Optional<ReviewOwnershipDTO> findOwnershipByBookingId(
                @Param("bookingId")
                Long bookingId
        );


        // =====================================================
        // LOCK REVIEW FOR HELPFUL UPDATE
        // =====================================================

        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("""
                SELECT r
                FROM Review r
                WHERE r.reviewId = :reviewId
                """)
        Optional<Review> findByIdForUpdate(
                @Param("reviewId")
                Long reviewId
        );

}
