package com.chat_service.dto.websocket;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ChatPresenceRequest {

    private Long userId;
}
