package com.chat_service.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import com.chat_service.entity.MessageRead;
import com.chat_service.entity.MessageReadId;

public interface MessageReadRepository
        extends JpaRepository<MessageRead, MessageReadId> {

    List<MessageRead> findByIdUserId(Long userId);

    List<MessageRead> findByIdMessageId(Long messageId);

    boolean existsByIdMessageIdAndIdUserId(
            Long messageId,
            Long userId);

    long countByIdUserIdAndIdMessageIdIn(
            Long userId,
            Iterable<Long> messageIds);

    // =========================================================
    // PERFORMANCE OPTIMIZATION - BATCH QUERY
    // =========================================================

    List<MessageRead> findByIdMessageIdIn(
            Collection<Long> messageIds);

    List<MessageRead> findByIdUserIdAndIdMessageIdIn(
            Long userId,
            Collection<Long> messageIds);

    @Query("""
            SELECT mr.id.messageId
            FROM MessageRead mr
            WHERE mr.id.userId = :userId
              AND mr.id.messageId IN :messageIds
            """)
    List<Long> findReadMessageIds(
            @Param("userId") Long userId,
            @Param("messageIds") Collection<Long> messageIds);

    // =========================================================
    // PERFORMANCE OPTIMIZATION - ATOMIC UPSERT
    // =========================================================

    @Transactional
    @Modifying
    @Query(value = """
            INSERT INTO message_reads (
                message_id,
                user_id
            )
            VALUES (
                :messageId,
                :userId
            )
            ON DUPLICATE KEY UPDATE
                read_at = message_reads.read_at
            """, nativeQuery = true)
    int markMessageAsRead(
            @Param("messageId") Long messageId,
            @Param("userId") Long userId);

    // =========================================================
    // PERFORMANCE OPTIMIZATION - BULK MARK AS READ
    // =========================================================

    @Transactional
    @Modifying
    @Query(value = """
            INSERT INTO message_reads (
                message_id,
                user_id
            )
            SELECT
                m.message_id,
                :userId
            FROM messages m
            WHERE m.room_id = :roomId
              AND m.sender_id <> :userId
              AND m.is_deleted = 0
              AND NOT EXISTS (
                  SELECT 1
                  FROM message_reads mr
                  WHERE mr.message_id = m.message_id
                    AND mr.user_id = :userId
              )
            ORDER BY m.message_id
            ON DUPLICATE KEY UPDATE
                read_at = message_reads.read_at
            """, nativeQuery = true)
    int markRoomMessagesAsRead(
            @Param("roomId") Long roomId,
            @Param("userId") Long userId);
}
