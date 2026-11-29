package com.moderation_service.service;

import org.springframework.stereotype.Service;

import com.moderation_service.dto.review.ReviewModerationRequestDTO;
import com.moderation_service.dto.review.ReviewModerationResponseDTO;
import com.moderation_service.dto.review.ReviewReplyModerationRequestDTO;

import lombok.RequiredArgsConstructor;

/** BE10/DB12: dùng chung luồng kiểm duyệt, giữ nguyên API Review. */
@Service
@RequiredArgsConstructor
public class ModerationReviewService {
    private final ModerationExecutionService execution;

    public ReviewModerationResponseDTO moderateReview(ReviewModerationRequestDTO request) {
        var r = execution.execute(ModerationExecutionService.Kind.REVIEW,
                request.getReviewId(), request.getUserId(), request.getComment(), request.getImageUrls());
        // Sửa lỗi bỏ sót max score của blood/dead body/weapon/horror trong code cũ.
        return ReviewModerationResponseDTO.builder()
                .isSafe(r.safe()).decision(r.decision.name()).moderationLogId(r.logId)
                .toxicityScore(r.toxicity).spamScore(r.spam).hateSpeechScore(r.hate)
                .violenceScore(r.violence).bloodScore(r.blood).goreScore(r.gore)
                .deadBodyScore(r.dead).weaponScore(r.weapon).horrorScore(r.horror)
                .adultContentScore(r.adult).confidenceScore(r.confidence).build();
    }

    public ReviewModerationResponseDTO moderateReviewReply(ReviewReplyModerationRequestDTO request) {
        var r = execution.execute(ModerationExecutionService.Kind.REPLY,
                request.getReviewId(), request.getProviderId(), request.getReplyContent(), null);
        // Giữ nguyên các trường ảnh không được gán ở response reply cũ.
        return ReviewModerationResponseDTO.builder()
                .isSafe(r.safe()).decision(r.decision.name()).moderationLogId(r.logId)
                .toxicityScore(r.toxicity).spamScore(r.spam).hateSpeechScore(r.hate)
                .confidenceScore(r.confidence).build();
    }
}
