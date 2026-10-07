package com.service_service.dto.admin.service;

import java.time.LocalDateTime;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminServiceReviewPageResponseDTO {

    private List<ReviewInfo> content;

    private Integer page;
    private Integer size;

    private Long totalElements;
    private Integer totalPages;

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReviewInfo {

        private Long reviewId;

        private Long bookingId;

        private Long userId;

        private String reviewerName;

        private Long providerId;

        private Long serviceId;

        private Long packageId;

        private String packageName;

        private Integer rating;

        private String comment;

        private Integer helpfulCount;

        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;

        private List<ReviewImageInfo> images;

        private ReviewReplyInfo reply;
    }

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReviewImageInfo {

        private Long imageId;

        private String imageUrl;

        private Integer displayOrder;

        private LocalDateTime createdAt;
    }

    @Getter
    @Setter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReviewReplyInfo {

        private Long replyId;

        private Long providerId;

        private String replyContent;

        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }
}
