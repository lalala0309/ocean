package com.chatbot_service.repository;

import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.chatbot_service.entity.ChatMessage;

public interface ChatMessageRepository
        extends JpaRepository<ChatMessage, Long> {

    List<ChatMessage> findBySessionIdOrderByCreatedAtAsc(
            String sessionId
    );

    List<ChatMessage> findBySessionIdOrderByCreatedAtDesc(
            String sessionId,
            Pageable pageable
    );
}