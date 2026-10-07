package com.review_service.service.admin;

import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.review_service.dto.admin.AdminServiceReviewPageDTO;
import com.review_service.entity.Review;
import com.review_service.entity.ReviewImage;
import com.review_service.entity.ReviewReply;
import com.review_service.enums.ReviewStatus;
import com.review_service.repository.ReviewImageRepository;
import com.review_service.repository.ReviewReplyRepository;
import com.review_service.repository.ReviewRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ReviewAdminInternalService {

    private final ReviewRepository reviewRepository;

    private final ReviewImageRepository reviewImageRepository;

    private final ReviewReplyRepository reviewReplyRepository;

    @Transactional(readOnly = true)
    public AdminServiceReviewPageDTO getByServiceId(
            Long serviceId,
            Integer rating,
            Long packageId,
            Boolean hasImages,
            Integer page,
            Integer size) {
        int safePage = page == null
                ? 0
                : Math.max(
                        0,
                        page);

        int safeSize = size == null
                ? 10
                : Math.max(
                        1,
                        Math.min(
                                size,
                                100));

        List<Review> reviews = reviewRepository
                .findByServiceIdAndStatusOrderByCreatedAtDesc(
                        serviceId,
                        ReviewStatus.VISIBLE);

        List<AdminServiceReviewPageDTO.ReviewInfo> filtered = reviews.stream()
                .filter(
                        review -> rating == null
                                || Objects.equals(
                                        review.getRating(),
                                        rating))
                .filter(
                        review -> packageId == null
                                || Objects.equals(
                                        review.getPackageId(),
                                        packageId))
                .map(
                        this::toReviewInfo)
                .filter(
                        review -> !Boolean.TRUE.equals(
                                hasImages)
                                || (review.getImages() != null
                                        && !review
                                                .getImages()
                                                .isEmpty()))
                .toList();

        long totalElements = filtered.size();

        int totalPages = totalElements == 0
                ? 0
                : (int) Math.ceil(
                        (double) totalElements
                                / safeSize);

        int fromIndex = Math.min(
                safePage
                        * safeSize,
                filtered.size());

        int toIndex = Math.min(
                fromIndex
                        + safeSize,
                filtered.size());

        List<AdminServiceReviewPageDTO.ReviewInfo> content = filtered.subList(
                fromIndex,
                toIndex);

        return AdminServiceReviewPageDTO
                .builder()
                .content(
                        content)
                .page(
                        safePage)
                .size(
                        safeSize)
                .totalElements(
                        totalElements)
                .totalPages(
                        totalPages)
                .build();
    }

    private AdminServiceReviewPageDTO.ReviewInfo toReviewInfo(
            Review review) {
        List<AdminServiceReviewPageDTO.ReviewImageInfo> images = reviewImageRepository
                .findByReviewReviewId(
                        review.getReviewId())
                .stream()
                .map(
                        this::toImageInfo)
                .toList();

        ReviewReply reply = reviewReplyRepository
                .findByReviewReviewId(
                        review.getReviewId())
                .orElse(null);

        return AdminServiceReviewPageDTO.ReviewInfo
                .builder()
                .reviewId(
                        review.getReviewId())
                .bookingId(
                        review.getBookingId())
                .userId(
                        review.getUserId())
                .providerId(
                        review.getProviderId())
                .serviceId(
                        review.getServiceId())
                .packageId(
                        review.getPackageId())
                .rating(
                        review.getRating())
                .comment(
                        review.getComment())
                .helpfulCount(
                        review.getHelpfulCount() != null
                                ? review.getHelpfulCount()
                                : 0)
                .createdAt(
                        review.getCreatedAt())
                .updatedAt(
                        review.getUpdatedAt())
                .images(
                        images)
                .reply(
                        reply != null
                                ? toReplyInfo(
                                        reply)
                                : null)
                .build();
    }

    private AdminServiceReviewPageDTO.ReviewImageInfo toImageInfo(
            ReviewImage image) {
        return AdminServiceReviewPageDTO.ReviewImageInfo
                .builder()
                .imageId(
                        image.getImageId())
                .imageUrl(
                        image.getImageUrl())
                .displayOrder(
                        image.getDisplayOrder())
                .createdAt(
                        image.getCreatedAt())
                .build();
    }

    private AdminServiceReviewPageDTO.ReviewReplyInfo toReplyInfo(
            ReviewReply reply) {
        return AdminServiceReviewPageDTO.ReviewReplyInfo
                .builder()
                .replyId(
                        reply.getReplyId())
                .providerId(
                        reply.getProviderId())
                .replyContent(
                        reply.getReplyContent())
                .createdAt(
                        reply.getCreatedAt())
                .updatedAt(
                        reply.getUpdatedAt())
                .build();
    }
}
