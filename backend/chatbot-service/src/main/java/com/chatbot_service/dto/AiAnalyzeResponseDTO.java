package com.chatbot_service.dto;

import lombok.*;

import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiAnalyzeResponseDTO {

    private String intent;

    private Map<String, Object> args;

    private Double confidence;

    private Boolean needAuth;

    private Boolean needClarification;

    private String clarificationQuestion;
}