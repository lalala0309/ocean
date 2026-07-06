package com.chat_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.chat_service.dto.client.provider.ProviderChatInfoResponse;
import com.chat_service.dto.client.provider.ProviderEmployeeChatInfoResponse;

@FeignClient(name = "PROVIDER-SERVICE")
public interface ProviderClient {

    @GetMapping("/api/providers/internal/chat/{providerId}/chat-info")
    ProviderChatInfoResponse getProviderChatInfo(
            @PathVariable("providerId") Long providerId);

    @GetMapping("/api/providers/internal/chat/{providerId}/employees")
    List<ProviderEmployeeChatInfoResponse> getProviderEmployees(
            @PathVariable("providerId") Long providerId);

    @GetMapping("/api/providers/internal/chat/{providerId}/employees/user/{staffUserId}")
    ProviderEmployeeChatInfoResponse getEmployeeByUserId(
            @PathVariable("providerId") Long providerId,
            @PathVariable("staffUserId") Long staffUserId);

    @GetMapping("/api/providers/internal/chat/owner/{ownerUserId}/chat-info")
    ProviderChatInfoResponse getProviderByOwnerUserId(
            @PathVariable("ownerUserId") Long ownerUserId);
}
