package com.chat_service.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.chat_service.entity.ChatViolation;

public interface ChatViolationRepository extends JpaRepository<ChatViolation, Long> {

    List<ChatViolation> findByMessageId(Long messageId);
}
