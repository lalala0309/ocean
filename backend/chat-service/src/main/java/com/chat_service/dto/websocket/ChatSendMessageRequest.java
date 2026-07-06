package com.chat_service.dto.websocket;

import com.chat_service.enums.MessageType;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ChatSendMessageRequest {

    private Long roomId;

    private Long senderId;

    private MessageType messageType;

    private String content;

    private Long replyToMessageId;
}
