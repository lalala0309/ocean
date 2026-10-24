package com.notification_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;


@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationReadAllResponseDTO {

    private int updatedCount;

    private long unreadCount;

    private String message;
}