package com.chat_service.dto.message;

import java.time.LocalDateTime;
import java.util.List;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class MessageResponse {

    private Long messageId;
    private Long roomId;

    private Long senderId;
    private String senderRole;
    private String senderName;
    private String senderAvatar;

    private String messageType;
    private String content;

    private String moderationStatus;
    private Boolean isDeleted;

    private LocalDateTime createdAt;

    private List<MessageAttachmentResponse> attachments;

    private Long replyToMessageId;
    private Long replyToSenderId;
    private String replyToSenderName;
    private String replyToContent;
    private String replyToType;
    private Boolean replyToRevoked;
}
