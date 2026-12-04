package com.chat_service.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.chat_service.entity.ChatRoomMember;
import com.chat_service.enums.MemberRole;

public interface ChatRoomMemberRepository
        extends JpaRepository<ChatRoomMember, Long> {

    List<ChatRoomMember> findByRoomId(Long roomId);

    List<ChatRoomMember> findByUserIdAndIsActiveTrue(
            Long userId);

    Optional<ChatRoomMember> findByRoomIdAndUserId(
            Long roomId,
            Long userId);

    boolean existsByRoomIdAndUserIdAndIsActiveTrue(
            Long roomId,
            Long userId);

    boolean existsByRoomIdAndUserIdAndMemberRoleAndIsActiveTrue(
            Long roomId,
            Long userId,
            MemberRole memberRole);

    List<ChatRoomMember> findByProviderIdAndMemberRoleAndIsActiveTrue(
            Long providerId,
            MemberRole memberRole);

    List<ChatRoomMember> findByEmployeeIdAndIsActiveTrue(
            Long employeeId);

    Optional<ChatRoomMember> findByRoomIdAndUserIdAndIsActiveTrue(
            Long roomId,
            Long userId);

    // =========================================================
    // PERFORMANCE OPTIMIZATION - BATCH QUERY
    // =========================================================

    List<ChatRoomMember> findByRoomIdIn(
            Collection<Long> roomIds);

    List<ChatRoomMember> findByRoomIdInAndIsActiveTrue(
            Collection<Long> roomIds);

    List<ChatRoomMember> findByRoomIdAndIsActiveTrue(
            Long roomId);

    List<ChatRoomMember> findByRoomIdAndUserIdInAndIsActiveTrue(
            Long roomId,
            Collection<Long> userIds);

    // =========================================================
    // PERFORMANCE OPTIMIZATION - BATCH TARGET MEMBER
    // =========================================================

    @Query("""
            SELECT m
            FROM ChatRoomMember m
            WHERE m.roomId IN :roomIds
              AND m.userId <> :userId
              AND m.memberId = (
                  SELECT MIN(m2.memberId)
                  FROM ChatRoomMember m2
                  WHERE m2.roomId = m.roomId
                    AND m2.userId <> :userId
              )
            """)
    List<ChatRoomMember> findFirstOtherMemberByRoomIds(
            @Param("roomIds") Collection<Long> roomIds,
            @Param("userId") Long userId);
}
