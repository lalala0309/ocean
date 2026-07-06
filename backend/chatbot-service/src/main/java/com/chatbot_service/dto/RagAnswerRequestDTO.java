package com.chatbot_service.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RagAnswerRequestDTO {

    private String question;
}