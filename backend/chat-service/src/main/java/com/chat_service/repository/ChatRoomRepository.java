package com.chat_service.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.chat_service.entity.ChatRoom;
import com.chat_service.enums.RoomStatus;
import com.chat_service.enums.RoomType;

public interface ChatRoomRepository
        extends JpaRepository<ChatRoom, Long> {

    Optional<ChatRoom> findByRoomKey(String roomKey);

    boolean existsByRoomKey(String roomKey);

    List<ChatRoom> findByProviderIdOrderByLastMessageAtDesc(
            Long providerId);

    List<ChatRoom> findByCustomerIdOrderByLastMessageAtDesc(
            Long customerId);

    List<ChatRoom> findByStaffUserIdOrderByLastMessageAtDesc(
            Long staffUserId);

    List<ChatRoom> findByOwnerUserIdOrderByLastMessageAtDesc(
            Long ownerUserId);

    List<ChatRoom> findByRoomTypeAndProviderId(
            RoomType roomType,
            Long providerId);

    List<ChatRoom> findByBookingId(Long bookingId);

    List<ChatRoom> findByBookingIdAndRoomType(
            Long bookingId,
            RoomType roomType);

    List<ChatRoom> findByStatus(RoomStatus status);

    // =========================================================
    // PERFORMANCE OPTIMIZATION - BATCH QUERY
    // =========================================================

    List<ChatRoom> findByRoomKeyIn(
            Collection<String> roomKeys);

    // =========================================================
    // PERFORMANCE OPTIMIZATION - PAGINATION
    // =========================================================

    Slice<ChatRoom> findByProviderIdOrderByLastMessageAtDescRoomIdDesc(
            Long providerId,
            Pageable pageable);

    Slice<ChatRoom> findByCustomerIdOrderByLastMessageAtDescRoomIdDesc(
            Long customerId,
            Pageable pageable);

    Slice<ChatRoom> findByStaffUserIdOrderByLastMessageAtDescRoomIdDesc(
            Long staffUserId,
            Pageable pageable);

    Slice<ChatRoom> findByOwnerUserIdOrderByLastMessageAtDescRoomIdDesc(
            Long ownerUserId,
            Pageable pageable);

    Slice<ChatRoom> findByProviderIdAndStatusOrderByLastMessageAtDescRoomIdDesc(
            Long providerId,
            RoomStatus status,
            Pageable pageable);

    // =========================================================
    // ACTIVE MEMBER ROOMS
    // =========================================================

    @Query("""
            SELECT r
            FROM ChatRoom r
            WHERE EXISTS (
                SELECT m.memberId
                FROM ChatRoomMember m
                WHERE m.roomId = r.roomId
                  AND m.userId = :userId
                  AND m.isActive = true
            )
            ORDER BY r.lastMessageAt DESC, r.roomId DESC
            """)
    Slice<ChatRoom> findActiveMemberRooms(
            @Param("userId") Long userId,
            Pageable pageable);
}
