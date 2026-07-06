package com.chat_service.dto.message;

import java.util.List;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class MessagePageResponse {

    private List<MessageResponse> messages;

    private Boolean hasMore;

    private Long nextBeforeMessageId;
}
