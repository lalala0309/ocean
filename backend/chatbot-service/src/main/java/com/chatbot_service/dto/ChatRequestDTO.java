package com.chatbot_service.dto;

import java.util.Map;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ChatRequestDTO {

    /**
     * Frontend giữ sessionId và gửi lại ở các lượt tiếp theo.
     * Nếu null, backend sẽ tự tạo UUID.
     */
    private String sessionId;
    private String guestId;


    @NotBlank(message = "Tin nhắn không được để trống")
    private String message;

    private Double latitude;

    private Double longitude;

    /**
     * Dùng khi frontend bấm nút hoặc card.
     *
     * Ví dụ:
     * SELECT_PROVIDER
     * SELECT_PACKAGE
     * SEND_LOCATION
     * SELECT_PAYMENT_METHOD
     * CONFIRM_CREATE_BOOKING
     */
    private String action;

    /**
     * Payload từ card hoặc nút.
     *
     * Backend vẫn phải xác thực ID.
     */
    private Map<String, Object> payload;
}