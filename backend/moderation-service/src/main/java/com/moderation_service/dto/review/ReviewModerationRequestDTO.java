package com.moderation_service.dto.review;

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
public class ReviewModerationRequestDTO {
    private Long reviewId;
    private Long bookingId;
    private Long userId;
    private Long providerId;
    private Long serviceId;
    private Integer rating;
    private String comment;
    private List<String> imageUrls;
}
