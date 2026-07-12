package com.moderation_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.moderation_service.dto.chat.ChatModerationRequestDTO;
import com.moderation_service.dto.chat.ChatModerationResponseDTO;
import com.moderation_service.dto.review.ReviewModerationRequestDTO;
import com.moderation_service.dto.review.ReviewModerationResponseDTO;
import com.moderation_service.dto.review.ReviewReplyModerationRequestDTO;
import com.moderation_service.entity.ModerationLog;
import com.moderation_service.repository.ModerationLogRepository;
import com.moderation_service.service.ModerationChatService;
import com.moderation_service.service.ModerationReviewService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/moderation")
@RequiredArgsConstructor
public class ModerationController {

    private final ModerationReviewService moderationReviewService;
    private final ModerationLogRepository moderationLogRepository;
    private final ModerationChatService moderationChatService;

    @PostMapping("/review")
    public ReviewModerationResponseDTO moderateReview(
            @RequestBody ReviewModerationRequestDTO request) {
        return moderationReviewService.moderateReview(request);
    }

    @GetMapping("/logs/{id}")
    public ModerationLog getLog(@PathVariable Long id) {
        return moderationLogRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Moderation log not found"));
    }

    @PostMapping("/review-replies")
    public ResponseEntity<ReviewModerationResponseDTO> moderateReviewReply(
            @RequestBody ReviewReplyModerationRequestDTO request) {

        return ResponseEntity.ok(
                moderationReviewService.moderateReviewReply(request));
    }

    @PostMapping("/chat")
    public ResponseEntity<ChatModerationResponseDTO> moderateChat(
            @RequestBody ChatModerationRequestDTO request) {

        return ResponseEntity.ok(
                moderationChatService.moderateChat(request));
    }
}
