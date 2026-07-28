package com.chatbot_service.entity;

import java.time.LocalDateTime;

import com.chatbot_service.enums.ChatSessionStatus;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "chat_sessions")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(
            name = "session_id",
            nullable = false,
            unique = true,
            length = 100
    )
    private String sessionId;

    @Column(name = "user_id")
    private Long userId;

    @Column(
            name = "guest_id",
            length = 100
    )
    private String guestId;

    @Column(
            name = "current_intent",
            length = 100
    )
    private String currentIntent;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "status",
            nullable = false,
            length = 30
    )
    private ChatSessionStatus status;

    @Column(
            name = "draft_data",
            nullable = false,
            columnDefinition = "json"
    )
    private String draftData;

    @Column(
            name = "created_at",
            nullable = false,
            updatable = false
    )
    private LocalDateTime createdAt;

    @Column(
            name = "updated_at",
            nullable = false
    )
    private LocalDateTime updatedAt;

    @Column(
            name = "last_activity_at",
            nullable = false
    )
    private LocalDateTime lastActivityAt;

    @Column(
            name = "expires_at",
            nullable = false
    )
    private LocalDateTime expiresAt;

    @Column(name = "closed_at")
    private LocalDateTime closedAt;

    @Column(
            name = "close_reason",
            length = 100
    )
    private String closeReason;

    @PrePersist
    public void prePersist() {
        LocalDateTime now = LocalDateTime.now();

        if (createdAt == null) {
            createdAt = now;
        }

        if (updatedAt == null) {
            updatedAt = now;
        }

        if (lastActivityAt == null) {
            lastActivityAt = now;
        }

        if (status == null) {
            status = ChatSessionStatus.ACTIVE;
        }

        if (draftData == null || draftData.isBlank()) {
            draftData = "{}";
        }
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public boolean isActive() {
        return status == ChatSessionStatus.ACTIVE;
    }

    public boolean isExpired() {
        return expiresAt != null
                && !expiresAt.isAfter(LocalDateTime.now());
    }

    public boolean belongsToUser(Long requestUserId) {
        return requestUserId != null
                && requestUserId.equals(userId);
    }

    public boolean belongsToGuest(String requestGuestId) {
        return requestGuestId != null
                && requestGuestId.equals(guestId);
    }

    public void touch(long expirationHours) {
        LocalDateTime now = LocalDateTime.now();

        this.lastActivityAt = now;
        this.updatedAt = now;
        this.expiresAt = now.plusHours(expirationHours);
    }

    public void close(String reason) {
        LocalDateTime now = LocalDateTime.now();

        this.status = ChatSessionStatus.CLOSED;
        this.closedAt = now;
        this.closeReason =
                reason == null || reason.isBlank()
                        ? "SESSION_CLOSED"
                        : reason.trim();
        this.updatedAt = now;
    }

    public void expire() {
        LocalDateTime now = LocalDateTime.now();

        this.status = ChatSessionStatus.EXPIRED;
        this.closedAt = now;
        this.closeReason = "SESSION_EXPIRED";
        this.updatedAt = now;
    }
}