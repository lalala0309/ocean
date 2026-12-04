package com.call_service.entity;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "call_sessions",
        indexes = {
                @Index(
                        name = "idx_call_booking",
                        columnList = "booking_id"
                ),
                @Index(
                        name = "idx_call_caller",
                        columnList = "caller_id"
                ),
                @Index(
                        name = "idx_call_receiver",
                        columnList = "receiver_id"
                ),
                @Index(
                        name = "idx_call_status",
                        columnList = "status"
                ),
                @Index(
                        name = "idx_call_ring_expires",
                        columnList = "ring_expires_at"
                ),
                @Index(
                        name = "idx_call_booking_created",
                        columnList = "booking_id, created_at"
                ),
                @Index(
                        name = "idx_call_arrival_evidence",
                        columnList = "booking_id, caller_id, receiver_id, started_at"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
public class CallSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "call_session_id")
    private Long callSessionId;

    @Column(
            name = "booking_id",
            nullable = false
    )
    private Long bookingId;

    @Column(
            name = "caller_id",
            nullable = false
    )
    private Long callerId;

    @Column(
            name = "receiver_id",
            nullable = false
    )
    private Long receiverId;

    /*
        * Phiên WebSocket của thiết bị thực hiện cuộc gọi.
        */
        @Column(
                name = "caller_socket_session_id",
                length = 128
        )
        private String callerSocketSessionId;

        /*
        * Phiên WebSocket của thiết bị nhận cuộc gọi.
        * Chỉ được cập nhật khi accept thành công.
        */
        @Column(
                name = "receiver_socket_session_id",
                length = 128
        )
        private String receiverSocketSessionId;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "call_type",
            nullable = false,
            length = 20
    )
    private CallType callType;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "status",
            nullable = false,
            length = 30
    )
    private CallStatus status;

    @Column(
            name = "started_at",
            nullable = false
    )
    private LocalDateTime startedAt;

    @Column(
            name = "ring_expires_at",
            nullable = false
    )
    private LocalDateTime ringExpiresAt;

    @Column(name = "accepted_at")
    private LocalDateTime acceptedAt;

    @Column(name = "ended_at")
    private LocalDateTime endedAt;

    @Column(name = "ended_by_id")
    private Long endedById;

    @Column(name = "duration_seconds")
    private Long durationSeconds;

    @Column(
            name = "created_at",
            nullable = false
    )
    private LocalDateTime createdAt;

    @Column(
            name = "updated_at",
            nullable = false
    )
    private LocalDateTime updatedAt;

    @Version
    @Column(
            name = "version",
            nullable = false
    )
    private Long version;

    @PrePersist
    public void prePersist() {
        LocalDateTime now =
                LocalDateTime.now();

        if (callType == null) {
            callType = CallType.AUDIO;
        }

        if (status == null) {
            status = CallStatus.RINGING;
        }

        if (startedAt == null) {
            startedAt = now;
        }

        if (ringExpiresAt == null) {
            ringExpiresAt =
                    now.plusSeconds(30);
        }

        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt =
                LocalDateTime.now();
    }
}