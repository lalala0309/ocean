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

/*
 * ============================================================
 * MODERATION CONTROLLER
 * ============================================================
 *
 * API trung gian để các service khác gọi moderation-service.
 *
 * Moderation-service sẽ:
 *
 * 1. Nhận dữ liệu review/chat.
 * 2. Gọi AI moderation-service.
 * 3. Lưu log moderation.
 * 4. Lưu kết quả scan.
 * 5. Nếu vi phạm thì lưu blocked_contents.
 */
@RestController
@RequestMapping("/api/moderation")
@RequiredArgsConstructor
public class ModerationController {

    /*
     * Xử lý moderation cho Review + Review Reply
     */
    private final ModerationReviewService moderationReviewService;

    /*
     * Truy xuất log moderation từ database
     */
    private final ModerationLogRepository moderationLogRepository;

    /*
     * Xử lý moderation cho Chat
     */
    private final ModerationChatService moderationChatService;

    /*
     * ========================================================
     * MODERATE REVIEW
     * ========================================================
     *
     * Dùng cho đánh giá của customer.
     *
     * Có thể kiểm tra:
     *
     * - nội dung text
     * - danh sách image URL
     */
    @PostMapping("/review")
    public ReviewModerationResponseDTO moderateReview(
            @RequestBody ReviewModerationRequestDTO request) {

        return moderationReviewService.moderateReview(request);
    }

    /*
     * ========================================================
     * GET MODERATION LOG
     * ========================================================
     *
     * Lấy moderation log theo ID.
     */
    @GetMapping("/logs/{id}")
    public ModerationLog getLog(
            @PathVariable Long id) {

        return moderationLogRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Moderation log not found"));
    }

    /*
     * ========================================================
     * MODERATE REVIEW REPLY
     * ========================================================
     *
     * Dùng kiểm tra nội dung phản hồi review của provider.
     */
    @PostMapping("/review-replies")
    public ResponseEntity<ReviewModerationResponseDTO> moderateReviewReply(
            @RequestBody ReviewReplyModerationRequestDTO request) {

        return ResponseEntity.ok(
                moderationReviewService.moderateReviewReply(request));
    }

    /*
     * ========================================================
     * MODERATE CHAT
     * ========================================================
     *
     * Kiểm tra:
     *
     * - text chat
     * - ảnh trong chat
     */
    @PostMapping("/chat")
    public ResponseEntity<ChatModerationResponseDTO> moderateChat(
            @RequestBody ChatModerationRequestDTO request) {

        return ResponseEntity.ok(
                moderationChatService.moderateChat(request));
    }
}
