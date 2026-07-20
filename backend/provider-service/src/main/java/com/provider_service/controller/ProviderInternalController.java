package com.provider_service.controller;

import com.provider_service.dto.ProviderCallIdentityResponseDTO;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.ProviderProfileRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/providers/internal")
@RequiredArgsConstructor
public class ProviderInternalController {

    private final ProviderProfileRepository
            providerProfileRepository;

    @GetMapping("/{profileId}/call-identity")
    public ProviderCallIdentityResponseDTO
    getCallIdentity(
            @PathVariable
            Long profileId
    ) {
        ProviderProfile profile =
                providerProfileRepository
                        .findByProfileId(
                                profileId
                        )
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Không tìm thấy provider"
                                )
                        );

        if (profile.getUserId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Provider chưa liên kết tài khoản người dùng"
            );
        }

        return new ProviderCallIdentityResponseDTO(
                profile.getProfileId(),
                profile.getUserId()
        );
    }
}