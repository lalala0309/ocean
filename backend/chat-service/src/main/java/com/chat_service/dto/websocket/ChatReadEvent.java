package com.chat_service.dto.websocket;

import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatReadEvent {

    private Long roomId;
    private Long userId;
    private LocalDateTime readAt;
}
