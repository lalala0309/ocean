package com.chat_service.dto.message;

import com.chat_service.enums.MessageType;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SendMessageRequest {

    private Long roomId;
    private Long senderId;
    private MessageType messageType;
    private String content;
    private Long replyToMessageId;
}
