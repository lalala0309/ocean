package com.chat_service.controller;

import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.stereotype.Controller;

import com.chat_service.dto.websocket.ChatPresenceRequest;
import com.chat_service.service.PresenceService;

import lombok.RequiredArgsConstructor;

@Controller
@RequiredArgsConstructor
public class ChatPresenceWebSocketController {

    private final PresenceService presenceService;

    @MessageMapping("/chat.online")
    public void online(ChatPresenceRequest request) {
        presenceService.userOnline(request.getUserId());
    }

    @MessageMapping("/chat.offline")
    public void offline(ChatPresenceRequest request) {
        presenceService.userOffline(request.getUserId());
    }
}
