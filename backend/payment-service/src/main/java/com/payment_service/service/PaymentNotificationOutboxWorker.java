package com.payment_service.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.client.ServiceInstance;
import org.springframework.cloud.client.discovery.DiscoveryClient;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.client.RestClient;

import com.payment_service.entity.PaymentNotificationOutbox;
import com.payment_service.repository.PaymentNotificationOutboxRepository;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class PaymentNotificationOutboxWorker {

    private final PaymentNotificationOutboxRepository repository;
    private final DiscoveryClient discoveryClient;
    private final TransactionTemplate transactionTemplate;
    private final RestClient restClient;
    private final String internalServiceKey;

    public PaymentNotificationOutboxWorker(
            PaymentNotificationOutboxRepository repository,
            DiscoveryClient discoveryClient,
            TransactionTemplate transactionTemplate,
            @Value("${internal.service-key}") String internalServiceKey
    ) {
        this.repository = repository;
        this.discoveryClient = discoveryClient;
        this.transactionTemplate = transactionTemplate;
        this.internalServiceKey = internalServiceKey;
        this.restClient = RestClient.create();
    }

    @Scheduled(
            fixedDelayString =
                    "${notification.outbox.poll-interval-ms:5000}"
    )
    public void processPendingNotifications() {

        List<Long> ids = transactionTemplate.execute(
                status -> repository.findReadyIds(
                        LocalDateTime.now(),
                        PageRequest.of(0, 50)
                )
        );

        if (ids == null || ids.isEmpty()) {
            return;
        }

        for (Long id : ids) {
            processOne(id);
        }
    }

    private void processOne(Long id) {

        PaymentNotificationOutbox outbox =
                transactionTemplate.execute(status -> {

                    int claimed = repository.claim(
                            id,
                            LocalDateTime.now()
                    );

                    if (claimed == 0) {
                        return null;
                    }

                    return repository.findById(id).orElse(null);
                });

        if (outbox == null) {
            return;
        }

        try {
            List<ServiceInstance> instances =
                    discoveryClient.getInstances(
                            "NOTIFICATION-SERVICE"
                    );

            if (instances == null || instances.isEmpty()) {
                throw new IllegalStateException(
                        "NOTIFICATION-SERVICE chưa đăng ký Eureka."
                );
            }

            String url = instances.get(0)
                    .getUri()
                    .toString()
                    + "/internal/notifications/events";

            restClient.post()
                    .uri(url)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header(
                            "X-Internal-Service-Key",
                            internalServiceKey
                    )
                    .body(outbox.getPayload())
                    .retrieve()
                    .toBodilessEntity();

            transactionTemplate.executeWithoutResult(status -> {
                PaymentNotificationOutbox current =
                        repository.findById(id).orElseThrow();

                current.setStatus("SENT");
                current.setSentAt(LocalDateTime.now());
                current.setLastError(null);

                repository.save(current);
            });

            log.info(
                    "Payment notification sent: id={}, eventType={}",
                    id,
                    outbox.getEventType()
            );

        } catch (Exception exception) {

            log.warn(
                    "Payment notification failed: id={}, error={}",
                    id,
                    exception.getMessage()
            );

            transactionTemplate.executeWithoutResult(status -> {
                PaymentNotificationOutbox current =
                        repository.findById(id).orElseThrow();

                int retries = current.getRetryCount() + 1;

                current.setRetryCount(retries);
                current.setStatus("RETRY");

                long delaySeconds = Math.min(
                        300L,
                        5L * (1L << Math.min(retries, 6))
                );

                current.setNextRetryAt(
                        LocalDateTime.now().plusSeconds(delaySeconds)
                );

                current.setLastError(exception.getMessage());

                repository.save(current);
            });
        }
    }
}