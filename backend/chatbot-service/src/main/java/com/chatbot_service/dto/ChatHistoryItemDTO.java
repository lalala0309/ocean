package com.chatbot_service.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatHistoryItemDTO {

    private String role;
    private String content;
}