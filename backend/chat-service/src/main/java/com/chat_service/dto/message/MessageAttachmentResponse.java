package com.chat_service.dto.message;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class MessageAttachmentResponse {
    private Long attachmentId;
    private String fileUrl;
    private String fileType;
    private String fileName;
    private Long fileSize;
}
