package com.chat_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.chat_service.entity.Message;
import com.chat_service.enums.MessageType;
import com.chat_service.enums.ModerationStatus;

public interface MessageRepository extends JpaRepository<Message, Long> {

    List<Message> findByRoomIdAndIsDeletedFalseOrderByCreatedAtAsc(Long roomId);

    List<Message> findTop50ByRoomIdAndIsDeletedFalseOrderByCreatedAtDesc(Long roomId);

    Optional<Message> findTopByRoomIdAndIsDeletedFalseOrderByCreatedAtDesc(Long roomId);

    List<Message> findBySenderIdOrderByCreatedAtDesc(Long senderId);

    List<Message> findByModerationStatus(ModerationStatus moderationStatus);

    long countByRoomIdAndSenderIdNotAndIsDeletedFalse(Long roomId, Long senderId);

    List<Message> findByRoomIdOrderByCreatedAtAsc(Long roomId);

    List<Message> findTop30ByRoomIdAndMessageTypeAndIsDeletedFalseAndContentContainingIgnoreCaseOrderByCreatedAtDesc(
            Long roomId,
            MessageType messageType,
            String keyword);

    List<Message> findByRoomIdAndIsDeletedFalseOrderByMessageIdDesc(
            Long roomId,
            Pageable pageable);

    List<Message> findByRoomIdAndIsDeletedFalseAndMessageIdLessThanOrderByMessageIdDesc(
            Long roomId,
            Long beforeMessageId,
            Pageable pageable);

    List<Message> findTop30ByRoomIdAndMessageTypeAndIsDeletedFalseAndModerationStatusInAndContentContainingIgnoreCaseOrderByCreatedAtDesc(
            Long roomId,
            MessageType messageType,
            List<ModerationStatus> moderationStatuses,
            String content);
}
