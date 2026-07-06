package com.chat_service.dto.client.booking;

import java.time.LocalDateTime;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class BookingChatInfoResponse {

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
