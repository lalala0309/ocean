package com.moderation_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.moderation_service.dto.ai.AiImageScanRequestDTO;
import com.moderation_service.dto.ai.AiImageScanResponseDTO;
import com.moderation_service.dto.ai.AiTextScanRequestDTO;
import com.moderation_service.dto.ai.AiTextScanResponseDTO;

@FeignClient(
        name = "ai-moderation-service",
        url = "${ai-moderation.url:http://localhost:9000}"
)
public interface AiModerationClient {

    @PostMapping("/ai/moderation/text/scan")
    AiTextScanResponseDTO scanText(
            @RequestBody AiTextScanRequestDTO request
    );

    @PostMapping("/ai/moderation/image/url")
    AiImageScanResponseDTO scanImage(
            @RequestBody AiImageScanRequestDTO request
    );
}
