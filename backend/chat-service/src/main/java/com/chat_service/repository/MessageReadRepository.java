package com.chat_service.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.chat_service.entity.MessageRead;
import com.chat_service.entity.MessageReadId;

public interface MessageReadRepository extends JpaRepository<MessageRead, MessageReadId> {

    List<MessageRead> findByIdUserId(Long userId);

    List<MessageRead> findByIdMessageId(Long messageId);

    boolean existsByIdMessageIdAndIdUserId(Long messageId, Long userId);

    long countByIdUserIdAndIdMessageIdIn(Long userId, Iterable<Long> messageIds);
}
