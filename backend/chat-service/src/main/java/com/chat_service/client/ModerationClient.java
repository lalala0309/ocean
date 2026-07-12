package com.chat_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.chat_service.dto.client.moderation.ChatModerationRequest;
import com.chat_service.dto.client.moderation.ChatModerationResponse;

@FeignClient(name = "MODERATION-SERVICE")
public interface ModerationClient {

    @PostMapping("/api/moderation/chat")
    ChatModerationResponse moderateChat(
            @RequestBody ChatModerationRequest request);
}
