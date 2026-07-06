package com.review_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.review_service.dto.moderation.ReviewModerationRequestDTO;
import com.review_service.dto.moderation.ReviewModerationResponseDTO;
import com.review_service.dto.reply.ReviewReplyModerationRequestDTO;

@FeignClient(name = "MODERATION-SERVICE")
public interface ModerationClient {

    @PostMapping("/api/moderation/review")
    ReviewModerationResponseDTO moderateReview(
            @RequestBody ReviewModerationRequestDTO request);

    @PostMapping("/api/moderation/review-replies")
    ReviewModerationResponseDTO moderateReviewReply(
            @RequestBody ReviewReplyModerationRequestDTO request);
}
