package com.moderation_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.moderation_service.dto.ai.AiImageScanRequestDTO;
import com.moderation_service.dto.ai.AiImageScanResponseDTO;
import com.moderation_service.dto.ai.AiTextScanRequestDTO;
import com.moderation_service.dto.ai.AiTextScanResponseDTO;

/*
 * ============================================================
 * FEIGN CLIENT GỌI AI MODERATION SERVICE
 * ============================================================
 *
 * URL được lấy từ:
 *
 * ai-moderation:
 *   url: ${AI_MODERATION_URL}
 *
 * Local:
 *   http://localhost:9000
 *
 * Kubernetes:
 *   http://ai-moderation:9000
 *
 * "ai-moderation" chính là Kubernetes Service
 * mà mình vừa tạo trước đó.
 */
@FeignClient(name = "ai-moderation-service", url = "${ai-moderation.url}")
public interface AiModerationClient {

    /*
     * ========================================================
     * TEXT MODERATION
     * ========================================================
     *
     * Gửi nội dung text sang AI service.
     *
     * AI endpoint:
     * POST /ai/moderation/text/scan
     *
     * Ví dụ:
     *
     * {
     * "text": "đụ mẹ mày"
     * }
     *
     * AI sẽ trả:
     *
     * toxicityScore
     * spamScore
     * hateSpeechScore
     * confidenceScore
     * isSafe
     * decision
     * detectedLanguage
     * reason
     */
    @PostMapping("/ai/moderation/text/scan")
    AiTextScanResponseDTO scanText(
            @RequestBody AiTextScanRequestDTO request);

    /*
     * ========================================================
     * IMAGE MODERATION
     * ========================================================
     *
     * Gửi URL ảnh sang AI service để kiểm tra.
     *
     * AI endpoint:
     * POST /ai/moderation/image/url
     *
     * Request ví dụ:
     *
     * {
     * "imageUrl": "https://..."
     * }
     *
     * AI sẽ phân tích:
     *
     * violence
     * blood
     * gore
     * dead body
     * weapon
     * horror
     * adult content
     * nudity
     */
    @PostMapping("/ai/moderation/image/url")
    AiImageScanResponseDTO scanImage(
            @RequestBody AiImageScanRequestDTO request);
}
