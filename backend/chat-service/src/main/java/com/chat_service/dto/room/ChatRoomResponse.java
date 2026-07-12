package com.chat_service.dto.room;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class ChatRoomResponse {

    private Long roomId;

    private String roomKey;

    private String roomType;

    private Long providerId;

    private Long bookingId;

    private Long customerId;

    private Long staffUserId;

    private String roomName;

    private String status;

    private LocalDateTime lastMessageAt;
    private String roomAvatar;
    private String providerName;
    private String providerAvatarUrl;
    private String providerPhone;
    private String providerEmail;
    private String providerAddress;
    private BigDecimal providerRatingAvg;
    private Integer providerRatingCount;
    private String providerStatus;
    private Boolean providerOpen;
    private String providerType;
    private String description;
    private Long serviceCategoryId;
    private String serviceCategoryName;
    private String bookingCode;
    private String bookingStatus;
    private String serviceName;
    private String packageName;
    private LocalDateTime scheduledTime;
    private Boolean bookingChatClosed;

}
