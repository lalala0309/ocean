package com.chatbot_service.dto;

import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RagAnswerResponseDTO {

    private String answer;

    private List<RagSourceDTO> sources;
}