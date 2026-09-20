package com.map_service.client;

import java.util.List;

import com.map_service.dto.ProviderEmployeeMapDTO;
import com.map_service.dto.ProviderPublicDTO;
import com.map_service.dto.ProviderIdentityDTO;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Feign Client dùng để map-service gọi sang provider-service.
 *
 * Dùng cho:
 * - lấy thông tin provider cá nhân để xác định người gửi GPS;
 * - lấy danh sách nhân viên của provider để hiển thị bản đồ nhân viên.
 */
@FeignClient(
        name = "provider-service",
        url = "${services.provider-service.url}"
)
public interface ProviderClient {

    /**
     * Lấy thông tin public của provider.
     *
     * Dùng khi booking không có staffUserId,
     * nghĩa là provider cá nhân tự thực hiện booking.
     */
    @GetMapping("/api/providers/profile/public/{providerId}")
    ProviderPublicDTO getProviderPublic(
            @PathVariable Long providerId
    );

    /**
     * Lấy danh sách nhân viên thuộc provider.
     *
     * Map Service dùng userId của từng nhân viên
     * để đọc vị trí từ Redis:
     * tracking:employee:{userId}
     */
    @GetMapping("/api/providers/internal/{providerId}/employees")
    List<ProviderEmployeeMapDTO> getEmployeesByProviderId(
            @PathVariable Long providerId
    );

    /**
     * Lấy thông tin định danh của provider theo userId của tài khoản chủ.
     *
     * Dùng khi Provider Web gọi chức năng bản đồ nhân viên:
     * - Map Service lấy authId từ JWT;
     * - gọi Provider Service để tìm provider profile tương ứng;
     * - lấy profileId để tiếp tục lấy danh sách nhân viên của provider.
     *
     * userId ở đây là authId của chủ Provider,
     * không phải userId của nhân viên.
     */
    @GetMapping("/api/providers/internal/by-user/{userId}/identity")
    ProviderIdentityDTO getProviderIdentityByUserId(
            @PathVariable Long userId
    );
}