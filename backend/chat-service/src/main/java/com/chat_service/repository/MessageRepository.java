package com.chat_service.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.chat_service.entity.Message;
import com.chat_service.enums.MessageType;
import com.chat_service.enums.ModerationStatus;

public interface MessageRepository
        extends JpaRepository<Message, Long> {

    List<Message> findByRoomIdAndIsDeletedFalseOrderByCreatedAtAsc(
            Long roomId);

    List<Message> findTop50ByRoomIdAndIsDeletedFalseOrderByCreatedAtDesc(
            Long roomId);

    Optional<Message> findTopByRoomIdAndIsDeletedFalseOrderByCreatedAtDesc(
            Long roomId);

    List<Message> findBySenderIdOrderByCreatedAtDesc(
            Long senderId);

    List<Message> findByModerationStatus(
            ModerationStatus moderationStatus);

    long countByRoomIdAndSenderIdNotAndIsDeletedFalse(
            Long roomId,
            Long senderId);

    @EntityGraph(attributePaths = "replyToMessage")
    List<Message> findByRoomIdOrderByCreatedAtAsc(
            Long roomId);

    List<Message> findTop30ByRoomIdAndMessageTypeAndIsDeletedFalseAndContentContainingIgnoreCaseOrderByCreatedAtDesc(
            Long roomId,
            MessageType messageType,
            String keyword);

    @EntityGraph(attributePaths = "replyToMessage")
    List<Message> findTop30ByRoomIdAndMessageTypeAndIsDeletedFalseAndModerationStatusInAndContentContainingIgnoreCaseOrderByCreatedAtDesc(
            Long roomId,
            MessageType messageType,
            List<ModerationStatus> moderationStatuses,
            String content);

    // =========================================================
    // PERFORMANCE OPTIMIZATION - CURSOR PAGINATION
    // =========================================================

    @EntityGraph(attributePaths = "replyToMessage")
    List<Message> findByRoomIdAndIsDeletedFalseOrderByMessageIdDesc(
            Long roomId,
            Pageable pageable);

    @EntityGraph(attributePaths = "replyToMessage")
    List<Message> findByRoomIdAndIsDeletedFalseAndMessageIdLessThanOrderByMessageIdDesc(
            Long roomId,
            Long beforeMessageId,
            Pageable pageable);

    // =========================================================
    // PERFORMANCE OPTIMIZATION - LATEST MESSAGE
    // =========================================================

    Optional<Message> findTopByRoomIdAndIsDeletedFalseOrderByCreatedAtDescMessageIdDesc(
            Long roomId);

    // =========================================================
    // PERFORMANCE OPTIMIZATION - UNREAD COUNT
    // =========================================================

    @Query("""
            SELECT COUNT(m)
            FROM Message m
            WHERE m.roomId = :roomId
              AND m.senderId <> :userId
              AND m.isDeleted = false
              AND NOT EXISTS (
                  SELECT mr.id.messageId
                  FROM MessageRead mr
                  WHERE mr.id.messageId = m.messageId
                    AND mr.id.userId = :userId
              )
            """)
    long countUnreadMessages(
            @Param("roomId") Long roomId,
            @Param("userId") Long userId);

    // =========================================================
    // UNREAD COUNT PROJECTION
    // =========================================================

    interface UnreadCountProjection {

        Long getRoomId();

        Long getUnreadCount();
    }

    // =========================================================
    // PERFORMANCE OPTIMIZATION - BATCH UNREAD COUNT
    // =========================================================

    @Query("""
            SELECT
                m.roomId AS roomId,
                COUNT(m) AS unreadCount
            FROM Message m
            WHERE m.roomId IN :roomIds
              AND m.senderId <> :userId
              AND m.isDeleted = false
              AND NOT EXISTS (
                  SELECT mr.id.messageId
                  FROM MessageRead mr
                  WHERE mr.id.messageId = m.messageId
                    AND mr.id.userId = :userId
              )
            GROUP BY m.roomId
            """)
    List<UnreadCountProjection> countUnreadMessagesByRoomIds(
            @Param("roomIds") Collection<Long> roomIds,
            @Param("userId") Long userId);

    // =========================================================
    // PERFORMANCE OPTIMIZATION - BATCH LATEST MESSAGES
    // =========================================================

    @Query(value = """
            SELECT m.*
            FROM chat_rooms r
            JOIN messages m
              ON m.message_id = (
                  SELECT m2.message_id
                  FROM messages m2
                  WHERE m2.room_id = r.room_id
                    AND m2.is_deleted = 0
                  ORDER BY
                      m2.created_at DESC,
                      m2.message_id DESC
                  LIMIT 1
              )
            WHERE r.room_id IN (:roomIds)
            """, nativeQuery = true)
    List<Message> findLatestMessagesByRoomIds(
            @Param("roomIds") Collection<Long> roomIds);
}
