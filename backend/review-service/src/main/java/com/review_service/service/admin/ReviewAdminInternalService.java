package com.review_service.service.admin;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.review_service.dto.admin.AdminServiceReviewPageDTO;
import com.review_service.entity.Review;
import com.review_service.entity.ReviewImage;
import com.review_service.entity.ReviewReply;
import com.review_service.enums.ReviewStatus;
import com.review_service.repository.ReviewImageRepository;
import com.review_service.repository.ReviewRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ReviewAdminInternalService {

    private final ReviewRepository reviewRepository;

    private final ReviewImageRepository reviewImageRepository;

    // =====================================================
    // DANH SÁCH ĐÁNH GIÁ THEO DỊCH VỤ
    // =====================================================

    @Transactional(readOnly = true)
    public AdminServiceReviewPageDTO getByServiceId(
            Long serviceId,
            Integer rating,
            Long packageId,
            Boolean hasImages,
            Integer page,
            Integer size
    ) {

        int safePage =
                page == null
                        ? 0
                        : Math.max(0, page);

        int safeSize =
                size == null
                        ? 10
                        : Math.max(
                                1,
                                Math.min(size, 100)
                        );

        // =================================================
        // 1. LỌC VÀ PHÂN TRANG TẠI DATABASE
        // =================================================

        Page<Review> reviewPage =
                reviewRepository.findAdminServiceReviews(
                        serviceId,
                        ReviewStatus.VISIBLE,
                        rating,
                        packageId,
                        Boolean.TRUE.equals(hasImages),
                        PageRequest.of(
                                safePage,
                                safeSize
                        )
                );

        List<Review> reviews =
                reviewPage.getContent();

        // =================================================
        // 2. XỬ LÝ TRANG KHÔNG CÓ DỮ LIỆU
        // =================================================

        if (reviews.isEmpty()) {

            return AdminServiceReviewPageDTO
                    .builder()
                    .content(List.of())
                    .page(safePage)
                    .size(safeSize)
                    .totalElements(
                            reviewPage.getTotalElements()
                    )
                    .totalPages(
                            reviewPage.getTotalPages()
                    )
                    .build();
        }

        // =================================================
        // 3. LẤY DANH SÁCH REVIEW ID
        // =================================================

        List<Long> reviewIds =
                reviews.stream()
                        .map(Review::getReviewId)
                        .toList();

        // =================================================
        // 4. LẤY HÌNH ẢNH THEO NHÓM
        // =================================================

        Map<Long, List<ReviewImage>> imagesByReviewId =
                reviewImageRepository
                        .findByReviewReviewIdIn(reviewIds)
                        .stream()
                        .collect(
                                Collectors.groupingBy(
                                        image ->
                                                image.getReview()
                                                        .getReviewId()
                                )
                        );

        // =================================================
        // 5. CHUYỂN ĐỔI DTO TRANG HIỆN TẠI
        // =================================================

        List<AdminServiceReviewPageDTO.ReviewInfo> content =
                reviews.stream()
                        .map(review ->
                                toReviewInfo(
                                        review,
                                        imagesByReviewId.getOrDefault(
                                                review.getReviewId(),
                                                List.of()
                                        )
                                )
                        )
                        .toList();

        // =================================================
        // 6. TRẢ RESPONSE
        // =================================================

        return AdminServiceReviewPageDTO
                .builder()
                .content(content)
                .page(safePage)
                .size(safeSize)
                .totalElements(
                        reviewPage.getTotalElements()
                )
                .totalPages(
                        reviewPage.getTotalPages()
                )
                .build();
    }

    // =====================================================
    // REVIEW DTO
    // =====================================================

    private AdminServiceReviewPageDTO.ReviewInfo toReviewInfo(
            Review review,
            List<ReviewImage> reviewImages
    ) {

        List<AdminServiceReviewPageDTO.ReviewImageInfo> images =
                reviewImages.stream()
                        .map(this::toImageInfo)
                        .toList();

        ReviewReply reply =
                review.getReply();

        return AdminServiceReviewPageDTO.ReviewInfo
                .builder()
                .reviewId(
                        review.getReviewId()
                )
                .bookingId(
                        review.getBookingId()
                )
                .userId(
                        review.getUserId()
                )
                .providerId(
                        review.getProviderId()
                )
                .serviceId(
                        review.getServiceId()
                )
                .packageId(
                        review.getPackageId()
                )
                .rating(
                        review.getRating()
                )
                .comment(
                        review.getComment()
                )
                .helpfulCount(
                        review.getHelpfulCount() != null
                                ? review.getHelpfulCount()
                                : 0
                )
                .createdAt(
                        review.getCreatedAt()
                )
                .updatedAt(
                        review.getUpdatedAt()
                )
                .images(images)
                .reply(
                        reply != null
                                ? toReplyInfo(reply)
                                : null
                )
                .build();
    }

    // =====================================================
    // IMAGE DTO
    // =====================================================

    private AdminServiceReviewPageDTO.ReviewImageInfo toImageInfo(
            ReviewImage image
    ) {

        return AdminServiceReviewPageDTO.ReviewImageInfo
                .builder()
                .imageId(
                        image.getImageId()
                )
                .imageUrl(
                        image.getImageUrl()
                )
                .displayOrder(
                        image.getDisplayOrder()
                )
                .createdAt(
                        image.getCreatedAt()
                )
                .build();
    }

    // =====================================================
    // REPLY DTO
    // =====================================================

    private AdminServiceReviewPageDTO.ReviewReplyInfo toReplyInfo(
            ReviewReply reply
    ) {

        return AdminServiceReviewPageDTO.ReviewReplyInfo
                .builder()
                .replyId(
                        reply.getReplyId()
                )
                .providerId(
                        reply.getProviderId()
                )
                .replyContent(
                        reply.getReplyContent()
                )
                .createdAt(
                        reply.getCreatedAt()
                )
                .updatedAt(
                        reply.getUpdatedAt()
                )
                .build();
    }
}