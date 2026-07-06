package com.chat_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.chat_service.dto.client.auth.UserInfoResponse;

@FeignClient(name = "AUTH-SERVICE")
public interface AuthClient {

    @GetMapping("/api/users/internal/{userId}/chat-info")
    UserInfoResponse getUserInfo(
            @PathVariable("userId") Long userId);
}
