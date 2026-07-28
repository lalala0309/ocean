package com.chatbot_service.dto;

import java.util.ArrayList;
import java.util.List;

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
public class RagAnswerResponseDTO {

    private String answer;

    @Builder.Default
    private List<RagSourceDTO> sources =
            new ArrayList<>();
}