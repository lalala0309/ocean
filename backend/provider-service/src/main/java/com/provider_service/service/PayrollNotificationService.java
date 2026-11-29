package com.provider_service.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import com.provider_service.client.NotificationClient;
import com.provider_service.dto.notification.NotificationEventRequestDTO;
import com.provider_service.entity.ProviderEmployee;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Báo cho nhân viên khi chủ shop bấm "đã trả" lương.
 * Chỉ gửi SAU KHI transaction commit; lỗi chỉ ghi log.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PayrollNotificationService {

    private final NotificationClient notificationClient;

    @Value("${notification.internal-service-key:}")
    private String notificationInternalKey;

    public void notifyEmployeePaid(
            ProviderEmployee employee,
            int paidCount,
            BigDecimal paidAmount,
            LocalDateTime from,
            LocalDateTime to
    ) {
        if (employee == null || employee.getUserId() == null || paidCount <= 0) {
            return;
        }

        Map<String, Object> data = new HashMap<>();
        data.put("paidCount", paidCount);
        data.put("paidAmount", String.valueOf(paidAmount));
        data.put("fromDate", String.valueOf(from));
        data.put("toDate", String.valueOf(to));

        NotificationEventRequestDTO request =
                NotificationEventRequestDTO.builder()
                        .eventId("PAYROLL:" + employee.getEmployeeId()
                                + ":" + System.currentTimeMillis())
                        .sourceService("PROVIDER-SERVICE")
                        .recipientUserId(employee.getUserId())
                        .eventType("PROVIDER_PAYROLL_PAID")
                        .referenceType("PAYROLL")
                        .referenceId(employee.getEmployeeId())
                        .occurredAt(LocalDateTime.now())
                        .data(data)
                        .build();

        Runnable task = () -> {
            try {
                notificationClient.sendEvent(notificationInternalKey, request);
            } catch (Exception exception) {
                log.warn("Gửi thông báo lương thất bại | employeeId={} | error={}",
                        employee.getEmployeeId(), exception.getMessage());
            }
        };

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                            task.run();
                        }
                    });
        } else {
            task.run();
        }
    }
}