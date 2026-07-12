package com.moderation_service.dto.chat;

import java.util.List;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ChatModerationRequestDTO {

    private Long roomId;
    private Long senderId;
    private String content;
    private List<String> imageUrls;
}
