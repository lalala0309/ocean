package com.chatbot_service.dto;

import lombok.*;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiAnalyzeRequestDTO {

    private String message;

    @Builder.Default
    private List<ChatHistoryItemDTO> history = List.of();

    private String currentIntent;
}