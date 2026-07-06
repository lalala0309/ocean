package com.chatbot_service.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RagSourceDTO {

    private String document_id;
    private String source;
    private String path;
    private Integer chunk_index;
    private String content;
}