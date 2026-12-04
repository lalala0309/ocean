package com.map_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.map_service.dto.ProviderEmployeeMapDTO;
import com.map_service.dto.ProviderIdentityDTO;
import com.map_service.dto.ProviderPublicDTO;

/**
 * Feign Client dùng để map-service gọi sang provider-service
 * thông qua Eureka Service Discovery.
 */
@FeignClient(name = "PROVIDER-SERVICE")
public interface ProviderClient {

    /**
     * Lấy thông tin public của provider.
     *
     * Dùng khi booking không có staffUserId,
     * nghĩa là provider cá nhân tự thực hiện booking.
     */
    @GetMapping("/api/providers/profile/public/{providerId}")
    ProviderPublicDTO getProviderPublic(
            @PathVariable("providerId") Long providerId);

    /**
     * Lấy danh sách nhân viên thuộc provider.
     *
     * Map Service dùng userId của từng nhân viên
     * để đọc vị trí từ Redis:
     * tracking:employee:{userId}
     */
    @GetMapping("/api/providers/internal/{providerId}/employees")
    List<ProviderEmployeeMapDTO> getEmployeesByProviderId(
            @PathVariable("providerId") Long providerId);

    /**
     * Lấy thông tin định danh của provider
     * theo userId của tài khoản chủ.
     */
    @GetMapping("/api/providers/internal/by-user/{userId}/identity")
    ProviderIdentityDTO getProviderIdentityByUserId(
            @PathVariable("userId") Long userId);
}
