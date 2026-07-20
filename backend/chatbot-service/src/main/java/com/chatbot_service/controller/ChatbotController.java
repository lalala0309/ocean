package com.chatbot_service.controller;

import com.chatbot_service.dto.ChatRequestDTO;
import com.chatbot_service.dto.ChatResponseDTO;
import com.chatbot_service.service.ChatbotService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chatbot")
@RequiredArgsConstructor
public class ChatbotController {

    private final ChatbotService chatbotService;

    @PostMapping("/message")
    public ResponseEntity<ChatResponseDTO> sendMessage(
            @Valid @RequestBody ChatRequestDTO request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                chatbotService.handleMessage(request, authentication)
        );
    }

    // Giữ alias /chat cho frontend cũ nếu đang gọi /api/chatbot/chat
    @PostMapping("/chat")
    public ResponseEntity<ChatResponseDTO> chat(
            @Valid @RequestBody ChatRequestDTO request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                chatbotService.handleMessage(request, authentication)
        );
    }
}