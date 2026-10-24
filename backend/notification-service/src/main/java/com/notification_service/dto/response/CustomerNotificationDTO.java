package com.notification_service.dto.response;

import java.time.LocalDateTime;
import java.util.Map;

import com.notification_service.entity.Notification;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;


@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CustomerNotificationDTO {

    private Long notificationId;

    private String type;

    private String category;

    private String title;

    private String content;

    private String referenceType;

    private Long referenceId;

    private String priority;

    private Boolean actionRequired;

    private String actionType;

    private String actionStatus;

    private Map<String, Object> metadata;

    private Boolean isRead;

    private LocalDateTime readAt;

    private LocalDateTime eventOccurredAt;

    private LocalDateTime createdAt;


    // =========================================================
    // ENTITY -> DTO
    // =========================================================

    public static CustomerNotificationDTO fromEntity(
            Notification notification
    ) {

        return CustomerNotificationDTO
                .builder()

                .notificationId(
                        notification.getNotificationId()
                )

                .type(
                        notification.getType()
                )

                .category(
                        notification.getCategory()
                )

                .title(
                        notification.getTitle()
                )

                .content(
                        notification.getContent()
                )

                .referenceType(
                        notification.getReferenceType()
                )

                .referenceId(
                        notification.getReferenceId()
                )

                .priority(
                        notification.getPriority()
                )

                .actionRequired(
                        notification.getActionRequired()
                )

                .actionType(
                        notification.getActionType()
                )

                .actionStatus(
                        notification.getActionStatus()
                )

                .metadata(
                        notification.getMetadata()
                )

                .isRead(
                        notification.getIsRead()
                )

                .readAt(
                        notification.getReadAt()
                )

                .eventOccurredAt(
                        notification.getEventOccurredAt()
                )

                .createdAt(
                        notification.getCreatedAt()
                )

                .build();
    }
}