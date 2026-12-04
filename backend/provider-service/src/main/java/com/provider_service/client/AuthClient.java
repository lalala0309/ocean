package com.provider_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;

import com.provider_service.dto.AuthLocationDTO;
import com.provider_service.dto.AuthUserInfoDTO;
import com.provider_service.dto.CreateEmployeeRequestDTO;
import com.provider_service.dto.CreateEmployeeResponseDTO;
import com.provider_service.dto.CreateProviderOwnerRequestDTO;
import com.provider_service.dto.CreateProviderOwnerResponseDTO;
import com.provider_service.dto.UpdateUserInfoRequestDTO;
import java.util.List;

@FeignClient(name = "AUTH-SERVICE")
public interface AuthClient {

    @PostMapping("/api/auth/internal/provider-owner")
    CreateProviderOwnerResponseDTO createProviderOwner(@RequestBody CreateProviderOwnerRequestDTO request);

    @GetMapping("/api/auth/internal/check-email")
    Boolean existsByEmail(@RequestParam("email") String email);

    @GetMapping("/api/auth/internal/check-phone")
    Boolean existsByPhone(@RequestParam("phone") String phone);

    @GetMapping("/api/users/internal/{authId}")
    AuthUserInfoDTO getUserInfoById(@PathVariable("authId") Long authId);

    @PostMapping("/api/auth/internal/employee")
    CreateEmployeeResponseDTO createEmployee(
            @RequestBody CreateEmployeeRequestDTO request);

    @PutMapping("/api/users/internal/{authId}")
    AuthUserInfoDTO updateUserInfoById(
            @PathVariable("authId") Long authId,
            @RequestBody UpdateUserInfoRequestDTO request);

    @PutMapping("/api/users/internal/{authId}/status")
    AuthUserInfoDTO updateUserStatus(
            @PathVariable("authId") Long authId,
            @RequestParam("status") String status);

        //Lấy vị trí bn auth
        @GetMapping("/api/auth/internal/locations")
        List<AuthLocationDTO> getLocationsByAuthIds(
                @RequestParam("authIds") List<Long> authIds
        );


    @PostMapping("/api/auth/internal/users/by-ids")
    List<AuthUserInfoDTO> getUsersByIds(
            @RequestBody List<Long> authIds,
            @org.springframework.web.bind.annotation.RequestHeader("X-Internal-Service-Key") String internalKey);

    @PostMapping("/api/auth/internal/users/ids-by-name")
    List<Long> findUserIdsByName(
            @RequestParam("keyword") String keyword,
            @org.springframework.web.bind.annotation.RequestHeader("X-Internal-Service-Key") String internalKey);
}
