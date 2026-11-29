package com.moderation_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.moderation_service.dto.ai.AiImageScanRequestDTO;
import com.moderation_service.dto.ai.AiImageScanResponseDTO;
import com.moderation_service.dto.ai.AiTextScanRequestDTO;
import com.moderation_service.dto.ai.AiTextScanResponseDTO;

/**
 * FEIGN CLIENT - AI MODERATION SERVICE
 *
 * Các kỹ thuật tối ưu:
 *
 * BE04 - HTTP Connection Pooling.
 * BE05 - HTTP Keep-Alive.
 * BE15 - Timeout / Resilience.
 * BE16 - Performance Monitoring.
 *
 * Connection Pool và Timeout được quản lý tập trung
 * thông qua application.yml và biến môi trường.
 *
 * Không tạo HTTP Client mới cho từng request.
 * Không tự động retry khi AI xử lý thất bại.
 * Không mặc định trả SAFE khi AI gặp lỗi.
 *
 * Local:
 * http://localhost:9000
 *
 * Kubernetes:
 * Sử dụng DNS và port của Kubernetes Service.
 */
@FeignClient(name = "ai-moderation-service", url = "${ai-moderation.url}")
public interface AiModerationClient {

    // ========================================================
    // TEXT MODERATION
    // ========================================================

    /**
     * Kiểm duyệt nội dung văn bản.
     *
     * Python AI sử dụng PhoBERT và Detoxify.
     *
     * Model đã được nạp trước bằng cơ chế Warm-up.
     *
     * Giữ nguyên toàn bộ request và response DTO.
     * Không thay đổi hợp đồng API hiện tại.
     */
    @PostMapping(value = "/ai/moderation/text/scan", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    AiTextScanResponseDTO scanText(
            @RequestBody AiTextScanRequestDTO request);

    // ========================================================
    // IMAGE MODERATION
    // ========================================================

    /**
     * Kiểm duyệt hình ảnh thông qua URL.
     *
     * Python AI sử dụng NudeNet và CLIP.
     *
     * Chỉ truyền URL, không tải và gửi lại toàn bộ
     * dữ liệu hình ảnh từ Java sang Python.
     *
     * Giảm dữ liệu truyền tải và bộ nhớ sử dụng
     * tại Moderation Service.
     */
    @PostMapping(value = "/ai/moderation/image/url", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    AiImageScanResponseDTO scanImage(
            @RequestBody AiImageScanRequestDTO request);
}
