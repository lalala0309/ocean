package com.chat_service.dto.websocket;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class ChatModerationErrorEvent {
    private Long roomId;
    private Long senderId;
    private String decision;
    private String message;
}
