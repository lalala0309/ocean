package com.chat_service.dto.websocket;

import com.chat_service.dto.message.MessageResponse;
import com.chat_service.enums.ChatEventType;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatMessageEvent {
    private ChatEventType eventType;
    private MessageResponse message;
}
