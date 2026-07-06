package com.moderation_service.dto.review;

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
public class ReviewReplyModerationRequestDTO {
    private Long reviewId;
    private Long providerId;
    private String replyContent;
}
