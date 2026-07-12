package com.review_service.dto.review;

import java.time.LocalDateTime;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReviewResponseDTO {

    private Long reviewId;
    private Long bookingId;
    private Long userId;
    private Long providerId;

    private Long serviceId;
    private Long packageId;

    private Integer rating;
    private String comment;
    private String status;
    private String moderationStatus;
    private List<String> imageUrls;
    private String reply;
    private LocalDateTime replyAt;
    private LocalDateTime createdAt;

    private String displayName;

    private String variant;
    private String packageName;

    private Integer helpfulCount;
    private Boolean helpfulByCurrentUser;
}
