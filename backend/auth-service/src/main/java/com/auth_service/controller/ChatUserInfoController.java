package com.auth_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.auth_service.dto.chat.ChatUserInfoResponseDTO;
import com.auth_service.service.ChatUserInfoService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/users/internal")
@RequiredArgsConstructor
public class ChatUserInfoController {

    private final ChatUserInfoService chatUserInfoService;

    @GetMapping("/{userId}/chat-info")
    public ResponseEntity<ChatUserInfoResponseDTO> getChatUserInfo(
            @PathVariable Long userId) {

        return ResponseEntity.ok(
                chatUserInfoService.getChatUserInfo(userId));
    }
}
