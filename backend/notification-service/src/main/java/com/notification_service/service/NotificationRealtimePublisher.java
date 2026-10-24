package com.notification_service.service;

import org.springframework.messaging.simp.SimpMessagingTemplate;

import org.springframework.stereotype.Service;

import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.notification_service.dto.event.NotificationActionUpdatedEventDTO;
import com.notification_service.dto.event.NotificationCreatedEventDTO;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;


@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationRealtimePublisher {

    private final SimpMessagingTemplate
            messagingTemplate;


    // =========================================================
    // NEW NOTIFICATION - AFTER COMMIT
    // =========================================================

    @TransactionalEventListener(
            phase = TransactionPhase.AFTER_COMMIT
    )
    public void onNotificationCreated(
            NotificationCreatedEventDTO event
    ) {

        if (
                event == null
                ||
                event.getRecipientUserId() == null
                ||
                event.getNotification() == null
        ) {

            return;
        }


        try {

            sendToUser(
                    event.getRecipientUserId(),
                    event.getNotification()
            );


            log.debug(
                    "Realtime notification CREATED pushed. "
                            + "notificationId={}, eventId={}, recipientUserId={}",

                    event.getNotification()
                            .getNotificationId(),

                    event.getNotification()
                            .getEventId(),

                    event.getRecipientUserId()
            );


        } catch (Exception exception) {

            log.warn(
                    "Realtime notification CREATED push failed after commit. "
                            + "notificationId={}, eventId={}, recipientUserId={}, error={}",

                    event.getNotification()
                            .getNotificationId(),

                    event.getNotification()
                            .getEventId(),

                    event.getRecipientUserId(),

                    exception.getMessage(),

                    exception
            );
        }
    }


    // =========================================================
    // ACTION UPDATE - AFTER COMMIT
    // =========================================================

    @TransactionalEventListener(
            phase = TransactionPhase.AFTER_COMMIT
    )
    public void onNotificationActionUpdated(
            NotificationActionUpdatedEventDTO event
    ) {

        if (
                event == null
                ||
                event.getRecipientUserId() == null
                ||
                event.getNotification() == null
        ) {

            return;
        }


        try {

            /*
             * Gửi lại cùng NotificationResponseDTO.
             *
             * notificationId KHÔNG đổi.
             *
             * Frontend sau này chỉ cần:
             *
             * existing notificationId
             * -> replace / upsert record
             *
             * Không cộng badge mới.
             */
            sendToUser(
                    event.getRecipientUserId(),
                    event.getNotification()
            );


            log.debug(
                    "Realtime notification ACTION_UPDATED pushed. "
                            + "notificationId={}, actionStatus={}, recipientUserId={}",

                    event.getNotification()
                            .getNotificationId(),

                    event.getNotification()
                            .getActionStatus(),

                    event.getRecipientUserId()
            );


        } catch (Exception exception) {

            /*
             * Notification DB đã COMMIT.
             *
             * Realtime lỗi không rollback dữ liệu.
             */
            log.warn(
                    "Realtime notification ACTION_UPDATED push failed after commit. "
                            + "notificationId={}, recipientUserId={}, error={}",

                    event.getNotification()
                            .getNotificationId(),

                    event.getRecipientUserId(),

                    exception.getMessage(),

                    exception
            );
        }
    }


    // =========================================================
    // SEND TO USER
    // =========================================================

    public void sendToUser(
            Long recipientUserId,
            Object payload
    ) {

        if (
                recipientUserId == null
                ||
                payload == null
        ) {

            return;
        }


        messagingTemplate
                .convertAndSendToUser(
                        String.valueOf(
                                recipientUserId
                        ),
                        "/queue/notifications",
                        payload
                );
    }
}