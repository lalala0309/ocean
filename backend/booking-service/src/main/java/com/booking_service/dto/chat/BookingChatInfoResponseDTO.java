package com.booking_service.dto.chat;

import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class BookingChatInfoResponseDTO {

    private Long bookingId;
    private Long customerId;
    private Long providerId;

    private Long employeeId;
    private Long staffUserId;

    private String bookingStatus;

    private String serviceName;
    private String packageName;
    private LocalDateTime scheduledTime;

    private String staffName;
    private String staffPhone;
}
