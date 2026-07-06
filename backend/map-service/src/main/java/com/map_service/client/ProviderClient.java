package com.map_service.client;

import com.map_service.dto.ProviderPublicDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Feign Client dùng để map-service gọi sang provider-service.
 *
 * Chỉ cần gọi provider-service trong trường hợp:
 * - Booking không có staffUserId
 * - Nghĩa là provider là cá nhân
 * - Khi đó người gửi GPS chính là provider.userId
 */
@FeignClient(
        name = "provider-service",
        url = "${services.provider-service.url}"
)
public interface ProviderClient {

    /**
     * API lấy thông tin public của provider.
     *
     * map-service cần provider.userId để biết ai được phép gửi GPS.
     */
    @GetMapping("/api/providers/profile/public/{providerId}")
    ProviderPublicDTO getProviderPublic(@PathVariable Long providerId);
}