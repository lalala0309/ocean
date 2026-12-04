package com.moderation_service.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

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

/**
 * ============================================================
 * MODERATION CONTROLLER
 * ============================================================
 *
 * API trung gian phục vụ kiểm duyệt nội dung Chat,
 * Review và Review Reply.
 *
 * Tiêu chuẩn tối ưu Ocean v2.0:
 *
 * BE06 - Query Optimization.
 * BE08 - DTO Optimization.
 * BE10 - Transaction Optimization.
 * BE15 - Error Handling / Resilience.
 * BE16 - Performance Monitoring.
 *
 * Nguyên tắc:
 *
 * - Controller chỉ tiếp nhận và chuyển tiếp request.
 * - Không trực tiếp thực hiện inference AI.
 * - Không mở transaction tại Controller.
 * - Không thực hiện truy vấn database dư thừa.
 * - Không cache kết quả kiểm duyệt tùy tiện.
 * - Giữ nguyên endpoint và cấu trúc response.
 * - Không mặc định SAFE khi kiểm duyệt thất bại.
 */
@RestController
@RequestMapping("/api/moderation")
@RequiredArgsConstructor
public class ModerationController {

    private final ModerationReviewService moderationReviewService;

    private final ModerationLogRepository moderationLogRepository;

    private final ModerationChatService moderationChatService;

    // ========================================================
    // MODERATE REVIEW
    // ========================================================

    /**
     * Kiểm duyệt đánh giá của khách hàng.
     *
     * Hỗ trợ:
     * - Nội dung văn bản.
     * - Danh sách URL hình ảnh.
     *
     * BE10:
     * Transaction được quản lý tại tầng Service.
     * Controller không giữ connection MySQL khi chờ AI.
     *
     * BE08:
     * Trả trực tiếp DTO, không chuyển đổi dữ liệu dư thừa.
     */
    @PostMapping(value = "/review", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ReviewModerationResponseDTO moderateReview(
            @RequestBody ReviewModerationRequestDTO request) {

        return moderationReviewService.moderateReview(request);
    }

    // ========================================================
    // GET MODERATION LOG
    // ========================================================

    /**
     * Lấy chi tiết một moderation log theo ID.
     *
     * BE06 / DB03:
     * Truy vấn trực tiếp bằng khóa chính log_id.
     *
     * Không sử dụng findAll().
     * Không kiểm tra existsById() trước findById(),
     * tránh phát sinh thêm một truy vấn không cần thiết.
     *
     * BE15:
     * Trả HTTP 404 khi không tìm thấy log.
     */
    @GetMapping(value = "/logs/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ModerationLog getLog(
            @PathVariable("id") Long id) {

        return moderationLogRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Moderation log not found"));
    }

    // ========================================================
    // MODERATE REVIEW REPLY
    // ========================================================

    /**
     * Kiểm duyệt nội dung phản hồi đánh giá của provider.
     *
     * BE08:
     * Giữ nguyên Request DTO và Response DTO.
     *
     * BE10:
     * Tầng Service chịu trách nhiệm gọi AI và lưu database.
     */
    @PostMapping(value = "/review-replies", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ReviewModerationResponseDTO> moderateReviewReply(
            @RequestBody ReviewReplyModerationRequestDTO request) {

        return ResponseEntity.ok(
                moderationReviewService.moderateReviewReply(request));
    }

    // ========================================================
    // MODERATE CHAT
    // ========================================================

    /**
     * Kiểm duyệt nội dung tin nhắn.
     *
     * Hỗ trợ:
     * - Văn bản.
     * - Hình ảnh.
     *
     * BE10:
     * Không mở transaction tại Controller.
     *
     * BE15:
     * Không ghi đè quyết định kiểm duyệt từ Service.
     *
     * Giữ nguyên nghiệp vụ:
     * - SAFE: cho phép.
     * - FLAGGED: cho phép kèm cảnh báo.
     * - BLOCKED: không cho phép.
     * - REVIEW_REQUIRED: không cho phép.
     */
    @PostMapping(value = "/chat", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ChatModerationResponseDTO> moderateChat(
            @RequestBody ChatModerationRequestDTO request) {

        return ResponseEntity.ok(
                moderationChatService.moderateChat(request));
    }
}
