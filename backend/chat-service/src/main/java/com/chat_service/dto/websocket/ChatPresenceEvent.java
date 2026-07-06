package com.chat_service.dto.websocket;

import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatPresenceEvent {

    private Long userId;
    private String status; // ONLINE / OFFLINE
    private LocalDateTime lastActiveAt;
}
