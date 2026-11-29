package com.provider_service.service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import com.provider_service.client.NotificationClient;
import com.provider_service.dto.notification.NotificationEventRequestDTO;
import com.provider_service.entity.EmployeeLeaveRequest;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Gửi thông báo nghỉ phép sang notification-service.
 *
 * Chỉ gửi SAU KHI transaction commit thành công.
 * Lỗi gửi thông báo chỉ ghi log, không làm hỏng việc duyệt/gửi đơn nghỉ.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class LeaveNotificationService {

    private final NotificationClient notificationClient;

    @Value("${notification.internal-service-key:}")
    private String notificationInternalKey;

    /** Nhân viên gửi yêu cầu nghỉ -> báo cho chủ provider. */
    public void notifyProviderNewRequest(EmployeeLeaveRequest leave) {
        Long providerUserId = leave.getEmployee().getProvider().getUserId();

        send(
                leave,
                providerUserId,
                "PROVIDER_LEAVE_REQUEST_NEW",
                "NEW"
        );
    }

    /** Provider duyệt hoặc từ chối -> báo cho nhân viên. */
    public void notifyEmployeeReviewed(EmployeeLeaveRequest leave) {
        boolean approved = "APPROVED".equals(leave.getStatus());

        send(
                leave,
                leave.getEmployee().getUserId(),
                approved ? "PROVIDER_LEAVE_APPROVED" : "PROVIDER_LEAVE_REJECTED",
                approved ? "APPROVED" : "REJECTED"
        );
    }

    // ---------------------------------------------------------

    private void send(
            EmployeeLeaveRequest leave,
            Long recipientUserId,
            String eventType,
            String suffix
    ) {
        if (leave == null
                || leave.getLeaveRequestId() == null
                || recipientUserId == null) {
            return;
        }

        Map<String, Object> data = new HashMap<>();
        data.put("leaveRequestId", leave.getLeaveRequestId());
        data.put("employeeName", leave.getEmployee().getDisplayName());
        data.put("leaveType", leave.getLeaveType());
        data.put("startDateTime", String.valueOf(leave.getStartDateTime()));
        data.put("endDateTime", String.valueOf(leave.getEndDateTime()));
        data.put("reason", leave.getReason());
        data.put("reviewNote", leave.getReviewNote());

        NotificationEventRequestDTO request =
                NotificationEventRequestDTO.builder()
                        .eventId("LEAVE:" + leave.getLeaveRequestId() + ":" + suffix)
                        .sourceService("PROVIDER-SERVICE")
                        .recipientUserId(recipientUserId)
                        .eventType(eventType)
                        .referenceType("LEAVE_REQUEST")
                        .referenceId(leave.getLeaveRequestId())
                        .occurredAt(LocalDateTime.now())
                        .data(data)
                        .build();

        Runnable task = () -> {
            try {
                notificationClient.sendEvent(notificationInternalKey, request);
            } catch (Exception exception) {
                log.warn(
                        "Gửi thông báo nghỉ phép thất bại | leaveRequestId={} | eventType={} | error={}",
                        leave.getLeaveRequestId(),
                        eventType,
                        exception.getMessage()
                );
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
