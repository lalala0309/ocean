package com.chat_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.chat_service.entity.ChatRoomMember;
import com.chat_service.enums.MemberRole;

public interface ChatRoomMemberRepository extends JpaRepository<ChatRoomMember, Long> {

    List<ChatRoomMember> findByRoomId(Long roomId);

    List<ChatRoomMember> findByUserIdAndIsActiveTrue(Long userId);

    Optional<ChatRoomMember> findByRoomIdAndUserId(Long roomId, Long userId);

    boolean existsByRoomIdAndUserIdAndIsActiveTrue(Long roomId, Long userId);

    boolean existsByRoomIdAndUserIdAndMemberRoleAndIsActiveTrue(
            Long roomId,
            Long userId,
            MemberRole memberRole);

    List<ChatRoomMember> findByProviderIdAndMemberRoleAndIsActiveTrue(
            Long providerId,
            MemberRole memberRole);

    List<ChatRoomMember> findByEmployeeIdAndIsActiveTrue(Long employeeId);

    Optional<ChatRoomMember> findByRoomIdAndUserIdAndIsActiveTrue(Long roomId, Long userId);
}
