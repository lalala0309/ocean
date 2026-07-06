package com.chat_service.dto.client.booking;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class BookingChatPermissionResponse {

    private Boolean allowed;
    private String reason;

    private Long bookingId;
    private Long customerId;
    private Long providerId;
    private Long staffUserId;

    private String bookingStatus;
}
