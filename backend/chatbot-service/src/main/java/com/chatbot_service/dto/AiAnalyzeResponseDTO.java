package com.chatbot_service.dto;

import java.util.Map;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiAnalyzeResponseDTO {

    private String intent;

    private Map<String, Object> args;

    private Double confidence;

    private Boolean needAuth;

    private Boolean needClarification;

    private String clarificationQuestion;
}