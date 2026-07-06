package com.chat_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.chat_service.entity.ChatRoom;
import com.chat_service.enums.RoomStatus;
import com.chat_service.enums.RoomType;

public interface ChatRoomRepository extends JpaRepository<ChatRoom, Long> {

    Optional<ChatRoom> findByRoomKey(String roomKey);

    boolean existsByRoomKey(String roomKey);

    List<ChatRoom> findByProviderIdOrderByLastMessageAtDesc(Long providerId);

    List<ChatRoom> findByCustomerIdOrderByLastMessageAtDesc(Long customerId);

    List<ChatRoom> findByStaffUserIdOrderByLastMessageAtDesc(Long staffUserId);

    List<ChatRoom> findByOwnerUserIdOrderByLastMessageAtDesc(Long ownerUserId);

    List<ChatRoom> findByRoomTypeAndProviderId(RoomType roomType, Long providerId);

    List<ChatRoom> findByBookingId(Long bookingId);

    List<ChatRoom> findByBookingIdAndRoomType(Long bookingId, RoomType roomType);

    List<ChatRoom> findByStatus(RoomStatus status);
}
