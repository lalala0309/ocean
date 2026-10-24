package com.notification_service.dto.event;

import com.notification_service.dto.response.NotificationResponseDTO;

import lombok.AllArgsConstructor;
import lombok.Getter;


@Getter
@AllArgsConstructor
public class NotificationCreatedEventDTO {

    private final Long recipientUserId;

    private final NotificationResponseDTO notification;
}