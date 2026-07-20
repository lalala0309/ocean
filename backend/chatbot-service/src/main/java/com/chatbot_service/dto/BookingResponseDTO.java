package com.chatbot_service.dto;

import lombok.Data;

@Data
public class BookingResponseDTO {
    private Long bookingId;
    private String status;
    private String paymentStatus;
    private String message;
}