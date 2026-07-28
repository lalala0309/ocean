package com.chatbot_service.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.chatbot_service.entity.ChatSession;
import com.chatbot_service.enums.ChatSessionStatus;

@Repository
public interface ChatSessionRepository
        extends JpaRepository<ChatSession, Long> {

    Optional<ChatSession> findBySessionId(
            String sessionId
    );

    Optional<ChatSession>
    findFirstByUserIdAndStatusOrderByUpdatedAtDesc(
            Long userId,
            ChatSessionStatus status
    );

    Optional<ChatSession>
    findFirstByGuestIdAndStatusOrderByUpdatedAtDesc(
            String guestId,
            ChatSessionStatus status
    );

    boolean existsByUserIdAndStatus(
            Long userId,
            ChatSessionStatus status
    );

    boolean existsByGuestIdAndStatus(
            String guestId,
            ChatSessionStatus status
    );

    List<ChatSession>
    findByStatusAndExpiresAtLessThanEqual(
            ChatSessionStatus status,
            LocalDateTime expiresAt
    );
}