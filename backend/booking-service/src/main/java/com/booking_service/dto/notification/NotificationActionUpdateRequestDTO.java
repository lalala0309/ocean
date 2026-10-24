package com.booking_service.dto.notification;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationActionUpdateRequestDTO {

    private Long recipientUserId;

    private String notificationType;

    private String referenceType;

    private Long referenceId;

    private String actionType;
}