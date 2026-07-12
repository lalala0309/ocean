package com.chat_service.dto.client.moderation;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ChatModerationResponse {

    private Boolean allowed;
    private String decision;
    private Long moderationLogId;
}
