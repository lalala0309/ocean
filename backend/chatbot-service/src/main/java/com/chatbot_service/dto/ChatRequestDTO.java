package com.chatbot_service.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ChatRequestDTO {

    private String sessionId;

    @NotBlank(message = "Tin nhắn không được để trống")
    private String message;

    private Double latitude;
    private Double longitude;
}