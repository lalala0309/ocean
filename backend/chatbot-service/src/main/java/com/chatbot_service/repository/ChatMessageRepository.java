package com.chatbot_service.repository;

import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.chatbot_service.entity.ChatMessage;

@Repository
public interface ChatMessageRepository
        extends JpaRepository<ChatMessage, Long> {

    List<ChatMessage>
    findBySessionIdOrderByCreatedAtAsc(
            String sessionId
    );

    List<ChatMessage>
    findBySessionIdOrderByCreatedAtDesc(
            String sessionId,
            Pageable pageable
    );

    long countBySessionId(
            String sessionId
    );

    void deleteBySessionId(
            String sessionId
    );
}