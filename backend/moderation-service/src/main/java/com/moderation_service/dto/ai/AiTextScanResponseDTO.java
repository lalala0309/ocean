package com.moderation_service.dto.ai;

import java.math.BigDecimal;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO tiếp nhận kết quả kiểm duyệt văn bản từ Python AI.
 *
 * BE08 - DTO Optimization:
 * Chỉ tiếp nhận dữ liệu cần thiết cho nghiệp vụ.
 *
 * BE15 - Resilience:
 * Tương thích khi Python bổ sung trường response.
 *
 * AI04 - Early Exit Compatibility:
 * Sử dụng quyết định kiểm duyệt do Python trả về.
 * Không mặc định nội dung an toàn khi AI gặp lỗi.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties(ignoreUnknown = true)
public class AiTextScanResponseDTO {

    // ========================================================
    // TEXT MODERATION SCORES
    // ========================================================

    // Điểm nội dung độc hại.
    private BigDecimal toxicityScore;

    // Điểm nội dung spam.
    private BigDecimal spamScore;

    // Điểm nội dung thù ghét.
    private BigDecimal hateSpeechScore;

    // Điểm tổng thể do Python AI trả về.
    private BigDecimal confidenceScore;

    // ========================================================
    // MODERATION DECISION
    // ========================================================

    // Không dùng giá trị mặc định true.
    // Null phải được Service xử lý như response không hợp lệ.
    @JsonProperty("isSafe")
    private Boolean isSafe;

    // SAFE | FLAGGED | BLOCKED
    private String decision;

    // ========================================================
    // METADATA
    // ========================================================

    // Ngôn ngữ nội dung được phát hiện.
    private String detectedLanguage;

    // Lý do hoặc thông tin kiểm duyệt từ AI.
    private String reason;
}
