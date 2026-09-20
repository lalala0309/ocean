package com.map_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.common_security.jwt.JwtUser;
import com.map_service.dto.ProviderEmployeeLocationDTO;
import com.map_service.service.ProviderEmployeeMapService;

import lombok.RequiredArgsConstructor;

/**
 * API phục vụ bản đồ theo dõi nhân viên của Provider.
 *
 * Provider không truyền providerId từ frontend.
 * Map Service lấy authId từ JWT để xác định đúng Provider đang đăng nhập.
 */
@RestController
@RequestMapping("/api/map/provider/employees")
@RequiredArgsConstructor
public class ProviderEmployeeMapController {

    private final ProviderEmployeeMapService providerEmployeeMapService;

    /**
     * Lấy danh sách nhân viên cùng vị trí GPS mới nhất.
     *
     * Nhân viên chưa có GPS vẫn được trả về,
     * nhưng hasLocation = false.
     */
    @GetMapping("/locations")
    public ResponseEntity<List<ProviderEmployeeLocationDTO>> getEmployeeLocations(
            @AuthenticationPrincipal JwtUser currentUser
    ) {
        if (currentUser == null) {
            throw new SecurityException("Bạn chưa đăng nhập");
        }

        return ResponseEntity.ok(
                providerEmployeeMapService.getMyEmployeeLocations(
                        currentUser.authId()
                )
        );
    }
}