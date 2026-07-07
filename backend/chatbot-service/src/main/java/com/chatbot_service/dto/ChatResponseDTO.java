package com.chatbot_service.dto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class ChatResponseDTO {

    private String sessionId;

    private String reply;

    private String intent;

    private Object data;
}