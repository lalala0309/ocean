package com.chat_service.dto.websocket;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ChatTypingEvent {
    private Long roomId;
    private Long userId;
    private String displayName;
    private Boolean typing;
}
