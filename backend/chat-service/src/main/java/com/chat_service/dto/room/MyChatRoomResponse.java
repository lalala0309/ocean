package com.chat_service.dto.room;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Builder
@Getter
@Setter
public class MyChatRoomResponse {

    private Long roomId;

    private String roomType;

    private String roomName;

    private String avatarUrl;

    private String lastMessage;

    private LocalDateTime lastMessageAt;

    private Long lastSenderId;

    private Integer unreadCount;

    // NEW
    private Long targetUserId;
    private String targetDisplayName;
    private String targetAvatarUrl;
    private String targetStatus;
    private LocalDateTime targetLastActiveAt;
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

    private String providerDescription;
    private Long providerServiceCategoryId;
    private String providerServiceCategoryName;

    private Long bookingId;
    private String bookingCode;
    private String bookingStatus;
    private String serviceName;
    private String packageName;
    private LocalDateTime scheduledTime;
    private Boolean bookingChatClosed;

}
