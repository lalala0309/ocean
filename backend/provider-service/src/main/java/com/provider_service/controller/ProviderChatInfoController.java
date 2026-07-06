package com.provider_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.provider_service.dto.chat.ProviderChatInfoResponseDTO;
import com.provider_service.dto.chat.ProviderEmployeeChatInfoResponseDTO;
import com.provider_service.service.ProviderChatInfoService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/providers/internal/chat")
@RequiredArgsConstructor
public class ProviderChatInfoController {

    private final ProviderChatInfoService providerChatInfoService;

    @GetMapping("/{providerId}/chat-info")
    public ResponseEntity<ProviderChatInfoResponseDTO> getProviderChatInfo(
            @PathVariable Long providerId) {

        return ResponseEntity.ok(
                providerChatInfoService.getProviderChatInfo(providerId));
    }

    @GetMapping("/{providerId}/employees")
    public ResponseEntity<List<ProviderEmployeeChatInfoResponseDTO>> getProviderEmployees(
            @PathVariable Long providerId) {

        return ResponseEntity.ok(
                providerChatInfoService.getProviderEmployees(providerId));
    }

    @GetMapping("/{providerId}/employees/user/{staffUserId}")
    public ResponseEntity<ProviderEmployeeChatInfoResponseDTO> getEmployeeByUserId(
            @PathVariable Long providerId,
            @PathVariable Long staffUserId) {

        return ResponseEntity.ok(
                providerChatInfoService.getEmployeeByUserId(providerId, staffUserId));
    }

    @GetMapping("/owner/{ownerUserId}/chat-info")
    public ResponseEntity<ProviderChatInfoResponseDTO> getProviderByOwnerUserId(
            @PathVariable Long ownerUserId) {

        return ResponseEntity.ok(
                providerChatInfoService.getProviderByOwnerUserId(ownerUserId));
    }
}
