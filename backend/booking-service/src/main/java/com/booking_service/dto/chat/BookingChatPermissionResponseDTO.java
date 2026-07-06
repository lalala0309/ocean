package com.booking_service.dto.chat;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class BookingChatPermissionResponseDTO {

    private Boolean allowed;
    private String reason;

    private Long bookingId;
    private Long customerId;
    private Long providerId;
    private Long staffUserId;

    private String bookingStatus;
}
