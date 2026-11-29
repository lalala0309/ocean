
package com.complaint_service.service;

import com.complaint_service.entity.Complaint;
import com.complaint_service.entity.ComplaintNotificationOutbox;
import com.complaint_service.repository.ComplaintNotificationOutboxRepository;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ComplaintNotificationOutboxService {

    private final ComplaintNotificationOutboxRepository repository;
    private final ObjectMapper objectMapper;

    @Transactional(propagation = Propagation.MANDATORY)
    public void enqueue(
            Complaint complaint,
            String eventType,
            String eventId,
            Map<String, Object> additionalData
    ) {
        if (complaint == null || complaint.getComplaintId() == null) {
            throw new IllegalArgumentException(
                "Khiếu nại chưa được lưu"
            );
        }

        if (complaint.getCustomerId() == null) {
            throw new IllegalArgumentException(
                "Không xác định được khách hàng nhận thông báo"
            );
        }

        Map<String, Object> data = new LinkedHashMap<>();

        data.put("complaintId", complaint.getComplaintId());
        data.put("bookingId", complaint.getBookingId());
        data.put("complaintTitle", complaint.getTitle());
        data.put(
            "status",
            complaint.getStatus() != null
                ? complaint.getStatus().name()
                : null
        );

        if (additionalData != null) {
            data.putAll(additionalData);
        }

        Map<String, Object> payload = new LinkedHashMap<>();

        payload.put("eventId", eventId);
        payload.put("sourceService", "COMPLAINT-SERVICE");
        payload.put("recipientUserId", complaint.getCustomerId());
        payload.put("eventType", eventType);
        payload.put("referenceType", "COMPLAINT");
        payload.put(
            "referenceId",
            String.valueOf(complaint.getComplaintId())
        );
        payload.put("occurredAt", LocalDateTime.now().toString());
        payload.put("data", data);

        String json;

        try {
            json = objectMapper.writeValueAsString(payload);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException(
                "Không thể chuyển sự kiện thông báo sang JSON",
                exception
            );
        }

        ComplaintNotificationOutbox outbox =
            ComplaintNotificationOutbox.builder()
                .eventId(eventId)
                .recipientUserId(complaint.getCustomerId())
                .eventType(eventType)
                .referenceType("COMPLAINT")
                .referenceId(
                    String.valueOf(complaint.getComplaintId())
                )
                .payload(json)
                .status("PENDING")
                .retryCount(0)
                .nextRetryAt(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build();

        repository.save(outbox);
    }

    /** Giống enqueue nhưng chọn người nhận (provider, nhân viên). */
    @Transactional(propagation = Propagation.MANDATORY)
    public void enqueueForRecipient(
            Complaint complaint,
            Long recipientUserId,
            String eventType,
            String eventId,
            Map<String, Object> additionalData
    ) {
        if (complaint == null
                || complaint.getComplaintId() == null
                || recipientUserId == null) {
            return;
        }

        Map<String, Object> data = new LinkedHashMap<>();

        data.put("complaintId", complaint.getComplaintId());
        data.put("bookingId", complaint.getBookingId());
        data.put("complaintTitle", complaint.getTitle());
        data.put(
            "status",
            complaint.getStatus() != null
                ? complaint.getStatus().name()
                : null
        );

        if (additionalData != null) {
            data.putAll(additionalData);
        }

        Map<String, Object> payload = new LinkedHashMap<>();

        payload.put("eventId", eventId);
        payload.put("sourceService", "COMPLAINT-SERVICE");
        payload.put("recipientUserId", recipientUserId);
        payload.put("eventType", eventType);
        payload.put("referenceType", "COMPLAINT");
        payload.put(
            "referenceId",
            String.valueOf(complaint.getComplaintId())
        );
        payload.put("occurredAt", LocalDateTime.now().toString());
        payload.put("data", data);

        String json;

        try {
            json = objectMapper.writeValueAsString(payload);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException(
                "Không thể chuyển sự kiện thông báo sang JSON",
                exception
            );
        }

        repository.save(
            ComplaintNotificationOutbox.builder()
                .eventId(eventId)
                .recipientUserId(recipientUserId)
                .eventType(eventType)
                .referenceType("COMPLAINT")
                .referenceId(String.valueOf(complaint.getComplaintId()))
                .payload(json)
                .status("PENDING")
                .retryCount(0)
                .nextRetryAt(LocalDateTime.now())
                .createdAt(LocalDateTime.now())
                .build()
        );
    }
}
