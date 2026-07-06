package com.review_service.dto.reply;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ReviewReplyRequestDTO {
    private Long providerId;
    private String replyContent;
}
