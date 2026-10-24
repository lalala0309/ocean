
package com.complaint_service.service;

import com.complaint_service.client.NotificationClient;
import com.complaint_service.entity.ComplaintNotificationOutbox;
import com.complaint_service.repository.ComplaintNotificationOutboxRepository;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class ComplaintNotificationOutboxWorker {

    private final ComplaintNotificationOutboxRepository repository;
    private final NotificationClient notificationClient;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate transactionTemplate;

    @Value("${app.notification.internal-service-key}")
    private String internalServiceKey;

    @Scheduled(
        fixedDelayString = "${app.notification.outbox-delay-ms:5000}"
    )
    public void process() {

        try {
            releaseExpiredClaims();

            List<ComplaintNotificationOutbox> pending =
                repository
                    .findByStatusAndNextRetryAtLessThanEqualOrderByCreatedAtAsc(
                        "PENDING",
                        LocalDateTime.now(),
                        PageRequest.of(0, 20)
                    );

            for (ComplaintNotificationOutbox event : pending) {
                processOne(event.getId());
            }

        } catch (Exception exception) {
            log.error(
                "Complaint notification outbox worker failed",
                exception
            );
        }
    }

    private void processOne(Long eventId) {

        LocalDateTime claimTime = LocalDateTime.now();

        Boolean claimed = transactionTemplate.execute(status -> {
            int updated = repository.claim(
                eventId,
                LocalDateTime.now(),
                claimTime
            );

            return updated == 1;
        });

        if (!Boolean.TRUE.equals(claimed)) {
            return;
        }

        ComplaintNotificationOutbox event =
            repository.findById(eventId).orElse(null);

        if (event == null) {
            return;
        }

        try {
            Map<String, Object> payload =
                objectMapper.readValue(
                    event.getPayload(),
                    new TypeReference<Map<String, Object>>() {}
                );

            notificationClient.sendEvent(
                internalServiceKey,
                payload
            );

            transactionTemplate.executeWithoutResult(status -> {
                int updated = repository.markSent(
                    eventId,
                    claimTime,
                    LocalDateTime.now()
                );

                if (updated != 1) {
                    log.warn(
                        "Outbox claim changed before marking SENT: {}",
                        eventId
                    );
                }
            });

            log.info(
                "Complaint notification delivered: eventId={}",
                event.getEventId()
            );

        } catch (Exception exception) {
            handleFailure(event, claimTime, exception);
        }
    }

    private void handleFailure(
            ComplaintNotificationOutbox event,
            LocalDateTime claimTime,
            Exception exception
    ) {
        int retryCount = event.getRetryCount() + 1;

        String newStatus =
            retryCount >= 10 ? "FAILED" : "PENDING";

        long delaySeconds = Math.min(
            30L * (1L << Math.min(retryCount - 1, 8)),
            3600L
        );

        LocalDateTime nextRetryAt =
            LocalDateTime.now().plusSeconds(delaySeconds);

        String error = String.valueOf(exception.getMessage());

        if (error.length() > 2000) {
            error = error.substring(0, 2000);
        }

        final String finalError = error;

        transactionTemplate.executeWithoutResult(status -> {
            repository.markFailure(
                event.getId(),
                claimTime,
                newStatus,
                retryCount,
                nextRetryAt,
                finalError
            );
        });

        log.warn(
            "Complaint notification delivery failed: eventId={}, retry={}, error={}",
            event.getEventId(),
            retryCount,
            finalError
        );
    }

    private void releaseExpiredClaims() {
        transactionTemplate.executeWithoutResult(status -> {
            repository.releaseExpiredClaims(
                LocalDateTime.now().minusMinutes(5),
                LocalDateTime.now()
            );
        });
    }
}
