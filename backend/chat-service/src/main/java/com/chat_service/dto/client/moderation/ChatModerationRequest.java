package com.chat_service.dto.client.moderation;

import java.util.List;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class ChatModerationRequest {

    private Long roomId;
    private Long senderId;
    private String content;
    private List<String> imageUrls;
}
