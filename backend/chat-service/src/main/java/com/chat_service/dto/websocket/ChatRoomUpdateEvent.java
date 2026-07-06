package com.chat_service.dto.websocket;

import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ChatRoomUpdateEvent {

    private Long roomId;

    private Long senderId;

    private String lastMessage;

    private LocalDateTime lastMessageAt;

    private String messageType;
}
