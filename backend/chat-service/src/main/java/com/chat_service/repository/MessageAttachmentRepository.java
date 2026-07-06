package com.chat_service.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.chat_service.entity.MessageAttachment;

public interface MessageAttachmentRepository extends JpaRepository<MessageAttachment, Long> {

    List<MessageAttachment> findByMessageId(Long messageId);

    List<MessageAttachment> findByMessageIdIn(List<Long> messageIds);
}
