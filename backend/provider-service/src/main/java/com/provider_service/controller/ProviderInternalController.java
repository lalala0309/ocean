package com.provider_service.controller;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.provider_service.dto.ProviderCallIdentityResponseDTO;
import com.provider_service.dto.ProviderEmployeeResponseDTO;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.ProviderProfileRepository;
import com.provider_service.service.ProviderEmployeeService;

import lombok.RequiredArgsConstructor;

import java.util.List;

@RestController
@RequestMapping("/api/providers/internal")
@RequiredArgsConstructor
public class ProviderInternalController {

    private final ProviderProfileRepository providerProfileRepository;
    private final ProviderEmployeeService providerEmployeeService;

    @GetMapping("/{profileId}/call-identity")
    public ProviderCallIdentityResponseDTO getCallIdentity(
            @PathVariable Long profileId) {

        ProviderProfile profile = providerProfileRepository
                .findByProfileId(profileId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy provider"));

        if (profile.getUserId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Provider chưa liên kết tài khoản người dùng");
        }

        return new ProviderCallIdentityResponseDTO(
                profile.getProfileId(),
                profile.getUserId());
    }

    @GetMapping("/{providerId}/employees")
    public List<ProviderEmployeeResponseDTO> getEmployees(
            @PathVariable Long providerId) {
        return providerEmployeeService.getEmployeesByProviderId(providerId);
    }

    @GetMapping("/by-user/{userId}/identity")
    public ProviderCallIdentityResponseDTO getProviderIdentityByUserId(
                @PathVariable Long userId) {

        ProviderProfile profile = providerProfileRepository
                .findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy provider của tài khoản này"
                ));

        return new ProviderCallIdentityResponseDTO(
                profile.getProfileId(),
                profile.getUserId()
        );
    }
}
