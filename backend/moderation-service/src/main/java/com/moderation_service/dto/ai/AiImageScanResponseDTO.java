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
 * DTO tiếp nhận kết quả kiểm duyệt hình ảnh từ Python AI.
 *
 * BE08 - DTO Optimization:
 * Chỉ tiếp nhận các trường cần thiết cho nghiệp vụ.
 *
 * BE15 - Resilience:
 * Tương thích khi Python AI bổ sung trường dữ liệu mới.
 *
 * AI04 - Early Exit Compatibility:
 * Giữ nguyên decision do Python AI trả về.
 * Không mặc định isSafe=true khi thiếu kết quả.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties(ignoreUnknown = true)
public class AiImageScanResponseDTO {

    // ========================================================
    // NUDENET - KIỂM DUYỆT NỘI DUNG NHẠY CẢM
    // ========================================================

    private BigDecimal adultContentScore;

    private Boolean nudityDetected;

    // ========================================================
    // CLIP - KIỂM DUYỆT HÌNH ẢNH
    // ========================================================

    private BigDecimal violenceScore;

    private BigDecimal bloodScore;

    private BigDecimal goreScore;

    private BigDecimal deadBodyScore;

    private BigDecimal weaponScore;

    private BigDecimal horrorScore;

    // ========================================================
    // KẾT QUẢ KIỂM DUYỆT
    // ========================================================

    // Điểm tổng thể do Python AI trả về.
    private BigDecimal confidenceScore;

    // Giữ nguyên tên JSON, không mặc định nội dung an toàn.
    @JsonProperty("isSafe")
    private Boolean isSafe;

    // SAFE | FLAGGED | BLOCKED
    // Service phải kiểm tra tính hợp lệ trước khi sử dụng.
    private String decision;

    // Dữ liệu chi tiết từ NudeNet và CLIP.
    // Giữ String để tương thích API và cột TEXT trong MySQL.
    private String objectDetected;
}
