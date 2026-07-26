package com.chat_service.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.chat_service.client.AuthClient;
import com.chat_service.client.BookingClient;
import com.chat_service.client.ProviderClient;
import com.chat_service.dto.client.auth.UserInfoResponse;
import com.chat_service.dto.client.booking.BookingChatInfoResponse;
import com.chat_service.dto.client.provider.ProviderChatInfoResponse;
import com.chat_service.dto.client.provider.ProviderEmployeeChatInfoResponse;
import com.chat_service.dto.room.ChatRoomResponse;
import com.chat_service.dto.room.CreateBookingStaffCustomerRoomRequest;
import com.chat_service.dto.room.CreateInternalStoreRoomRequest;
import com.chat_service.dto.room.CreateOwnerStaffRoomRequest;
import com.chat_service.dto.room.CreateStoreCustomerRoomRequest;
import com.chat_service.dto.room.MyChatRoomResponse;
import com.chat_service.entity.ChatRoom;
import com.chat_service.entity.ChatRoomMember;
import com.chat_service.entity.Message;
import com.chat_service.enums.MemberRole;
import com.chat_service.enums.RoomStatus;
import com.chat_service.enums.RoomType;
import com.chat_service.repository.ChatRoomMemberRepository;
import com.chat_service.repository.ChatRoomRepository;
import com.chat_service.repository.MessageReadRepository;
import com.chat_service.repository.MessageRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ChatRoomService {

    private final ChatRoomRepository chatRoomRepository;
    private final ChatRoomMemberRepository chatRoomMemberRepository;
    private final MessageRepository messageRepository;
    private final MessageReadRepository messageReadRepository;
    private final AuthClient authClient;
    private final ProviderClient providerClient;
    private final BookingClient bookingClient;
    private final PresenceService presenceService;

    @Transactional
    public ChatRoomResponse createOrOpenInternalStore(CreateInternalStoreRoomRequest request) {

        ProviderChatInfoResponse provider = providerClient.getProviderChatInfo(request.getProviderId());
        System.out.println("=== DEBUG chat-service nhận được ===");
        System.out.println("providerId = " + provider.getProviderId());
        System.out.println("providerType = [" + provider.getProviderType() + "]");
        System.out.println("=====================================");
        if (!"ORGANIZATION".equals(provider.getProviderType())) {
            throw new RuntimeException("Chỉ cửa hàng tổ chức mới có phòng INTERNAL_STORE");
        }

        String roomKey = "INTERNAL_STORE:" + provider.getProviderId();

        ChatRoom room = chatRoomRepository.findByRoomKey(roomKey)
                .orElseGet(() -> {
                    ChatRoom newRoom = ChatRoom.builder()
                            .roomKey(roomKey)
                            .roomType(RoomType.INTERNAL_STORE)
                            .providerId(provider.getProviderId())
                            .ownerUserId(provider.getOwnerUserId())
                            .roomName("Nội bộ - " + provider.getShopName())
                            .status(RoomStatus.ACTIVE)
                            .lastMessageAt(LocalDateTime.now())
                            .build();

                    ChatRoom savedRoom = chatRoomRepository.save(newRoom);

                    UserInfoResponse owner = authClient.getUserInfo(provider.getOwnerUserId());

                    addMember(
                            savedRoom.getRoomId(),
                            owner.getAuthId(),
                            MemberRole.OWNER,
                            owner.getFullName(),
                            owner.getAvatarUrl(),
                            provider.getProviderId(),
                            null);

                    List<ProviderEmployeeChatInfoResponse> employees = providerClient
                            .getProviderEmployees(provider.getProviderId());

                    for (ProviderEmployeeChatInfoResponse employee : employees) {
                        addMember(
                                savedRoom.getRoomId(),
                                employee.getUserId(),
                                MemberRole.STAFF,
                                employee.getDisplayName(),
                                employee.getAvatarUrl(),
                                provider.getProviderId(),
                                employee.getEmployeeId());
                    }

                    return savedRoom;
                });

        return toResponse(room);
    }

    @Transactional
    public ChatRoomResponse createOrOpenStoreCustomer(CreateStoreCustomerRoomRequest request) {

        ProviderChatInfoResponse provider = providerClient.getProviderChatInfo(request.getProviderId());
        UserInfoResponse customer = authClient.getUserInfo(request.getCustomerId());
        UserInfoResponse owner = authClient.getUserInfo(provider.getOwnerUserId());

        String roomKey = "STORE_CUSTOMER:" + provider.getProviderId() + ":" + customer.getAuthId();

        ChatRoom room = chatRoomRepository.findByRoomKey(roomKey)
                .orElseGet(() -> {
                    ChatRoom newRoom = ChatRoom.builder()
                            .roomKey(roomKey)
                            .roomType(RoomType.STORE_CUSTOMER)
                            .providerId(provider.getProviderId())
                            .ownerUserId(provider.getOwnerUserId())
                            .customerId(customer.getAuthId())
                            .roomName(provider.getShopName())
                            .status(RoomStatus.ACTIVE)
                            .lastMessageAt(LocalDateTime.now())
                            .build();

                    ChatRoom savedRoom = chatRoomRepository.save(newRoom);

                    addMember(
                            savedRoom.getRoomId(),
                            owner.getAuthId(),
                            MemberRole.OWNER,
                            owner.getFullName(),
                            owner.getAvatarUrl(),
                            provider.getProviderId(),
                            null);

                    addMember(
                            savedRoom.getRoomId(),
                            customer.getAuthId(),
                            MemberRole.CUSTOMER,
                            customer.getFullName(),
                            customer.getAvatarUrl(),
                            provider.getProviderId(),
                            null);

                    return savedRoom;
                });

        return toResponse(room);
    }

    @Transactional
    public ChatRoomResponse createOrOpenOwnerStaff(CreateOwnerStaffRoomRequest request) {

        ProviderChatInfoResponse provider = providerClient.getProviderChatInfo(request.getProviderId());

        if (!"ORGANIZATION".equals(provider.getProviderType())) {
            throw new RuntimeException("Cửa hàng cá nhân không có phòng OWNER_STAFF");
        }

        UserInfoResponse owner = authClient.getUserInfo(provider.getOwnerUserId());
        ProviderEmployeeChatInfoResponse staff = providerClient.getEmployeeByUserId(provider.getProviderId(),
                request.getStaffUserId());

        String roomKey = "OWNER_STAFF:" + provider.getProviderId() + ":" + staff.getUserId();

        ChatRoom room = chatRoomRepository.findByRoomKey(roomKey)
                .orElseGet(() -> {
                    ChatRoom newRoom = ChatRoom.builder()
                            .roomKey(roomKey)
                            .roomType(RoomType.OWNER_STAFF)
                            .providerId(provider.getProviderId())
                            .ownerUserId(provider.getOwnerUserId())
                            .employeeId(staff.getEmployeeId())
                            .staffUserId(staff.getUserId())
                            .roomName(staff.getDisplayName())
                            .status(RoomStatus.ACTIVE)
                            .lastMessageAt(LocalDateTime.now())
                            .build();

                    ChatRoom savedRoom = chatRoomRepository.save(newRoom);

                    addMember(savedRoom.getRoomId(), owner.getAuthId(), MemberRole.OWNER,
                            owner.getFullName(), owner.getAvatarUrl(), provider.getProviderId(), null);

                    addMember(savedRoom.getRoomId(), staff.getUserId(), MemberRole.STAFF,
                            staff.getDisplayName(), staff.getAvatarUrl(), provider.getProviderId(),
                            staff.getEmployeeId());

                    return savedRoom;
                });

        return toResponse(room);
    }

    private boolean isBookingChatClosed(String status) {
        if (status == null)
            return false;

        return status.equalsIgnoreCase("COMPLETED")
                || status.equalsIgnoreCase("CANCELLED")
                || status.equalsIgnoreCase("REJECTED");
    }

    @Transactional
    public ChatRoomResponse createOrOpenBookingStaffCustomer(CreateBookingStaffCustomerRoomRequest request) {

        BookingChatInfoResponse booking = bookingClient.getBookingChatInfo(request.getBookingId());

        ProviderChatInfoResponse provider = providerClient.getProviderChatInfo(booking.getProviderId());

        if (!"ORGANIZATION".equals(provider.getProviderType())) {
            throw new RuntimeException("Cửa hàng cá nhân không tạo phòng BOOKING_STAFF_CUSTOMER");
        }

        if (booking.getStaffUserId() == null || booking.getEmployeeId() == null) {
            throw new RuntimeException("Booking chưa được phân công nhân viên");
        }

        UserInfoResponse customer = authClient.getUserInfo(booking.getCustomerId());
        ProviderEmployeeChatInfoResponse staff = providerClient.getEmployeeByUserId(booking.getProviderId(),
                booking.getStaffUserId());

        String roomKey = "BOOKING_STAFF_CUSTOMER:" + booking.getBookingId();

        ChatRoom room = chatRoomRepository.findByRoomKey(roomKey)
                .orElseGet(() -> {
                    ChatRoom newRoom = ChatRoom.builder()
                            .roomKey(roomKey)
                            .roomType(RoomType.BOOKING_STAFF_CUSTOMER)
                            .providerId(booking.getProviderId())
                            .customerId(booking.getCustomerId())
                            .employeeId(booking.getEmployeeId())
                            .staffUserId(booking.getStaffUserId())
                            .bookingId(booking.getBookingId())
                            .roomName("#SO" + booking.getBookingId())
                            .status(RoomStatus.ACTIVE)
                            .lastMessageAt(LocalDateTime.now())
                            .build();

                    ChatRoom savedRoom = chatRoomRepository.save(newRoom);

                    addMember(savedRoom.getRoomId(), customer.getAuthId(), MemberRole.CUSTOMER,
                            customer.getFullName(), customer.getAvatarUrl(), booking.getProviderId(), null);

                    addMember(savedRoom.getRoomId(), staff.getUserId(), MemberRole.STAFF,
                            staff.getDisplayName(), staff.getAvatarUrl(), booking.getProviderId(),
                            staff.getEmployeeId());

                    return savedRoom;
                });

        return toResponse(room);
    }

    private void ensureOwnerStaffRooms(Long ownerUserId) {
        ProviderChatInfoResponse provider;

        try {
            provider = providerClient.getProviderByOwnerUserId(ownerUserId);
        } catch (Exception e) {
            return;
        }

        if (!"ORGANIZATION".equals(provider.getProviderType())) {
            return;
        }

        List<ProviderEmployeeChatInfoResponse> employees = providerClient
                .getProviderEmployees(provider.getProviderId());

        for (ProviderEmployeeChatInfoResponse employee : employees) {
            if (Boolean.FALSE.equals(employee.getActive())) {
                continue;
            }

            CreateOwnerStaffRoomRequest request = new CreateOwnerStaffRoomRequest();
            request.setProviderId(provider.getProviderId());
            request.setOwnerUserId(ownerUserId);
            request.setStaffUserId(employee.getUserId());
            request.setEmployeeId(employee.getEmployeeId());

            createOrOpenOwnerStaff(request);
        }
    }

    public List<MyChatRoomResponse> getMyRooms(Long userId) {
        ensureOwnerStaffRooms(userId);
        return chatRoomMemberRepository.findByUserIdAndIsActiveTrue(userId)
                .stream()
                .map(member -> {
                    ChatRoom room = chatRoomRepository.findById(member.getRoomId())
                            .orElseThrow(() -> new RuntimeException("Không tìm thấy phòng chat"));

                    Message lastMessage = messageRepository
                            .findTopByRoomIdAndIsDeletedFalseOrderByCreatedAtDesc(room.getRoomId())
                            .orElse(null);

                    String lastMessageContent = null;

                    if (lastMessage != null) {
                        if (lastMessage.getMessageType() != null
                                && "IMAGE".equals(lastMessage.getMessageType().name())) {
                            lastMessageContent = "[Hình ảnh]";
                        } else {
                            lastMessageContent = lastMessage.getContent();
                        }
                    }

                    Long targetUserId = chatRoomMemberRepository
                            .findByRoomId(room.getRoomId())
                            .stream()
                            .filter(m -> !m.getUserId().equals(userId))
                            .findFirst()
                            .map(ChatRoomMember::getUserId)
                            .orElse(null);
                    String targetDisplayName = null;
                    String targetAvatarUrl = null;

                    if (targetUserId != null) {
                        try {
                            UserInfoResponse target = authClient.getUserInfo(targetUserId);

                            targetDisplayName = target.getFullName();
                            targetAvatarUrl = target.getAvatarUrl();

                        } catch (Exception ignored) {
                        }
                    }

                    Long unreadCount = countUnreadMessages(room.getRoomId(), userId);

                    ProviderChatInfoResponse provider = providerClient.getProviderChatInfo(room.getProviderId());

                    String bookingCode = null;
                    String bookingStatus = null;
                    String serviceName = null;
                    String packageName = null;
                    LocalDateTime scheduledTime = null;
                    Boolean bookingChatClosed = false;

                    if (room.getRoomType() == RoomType.BOOKING_STAFF_CUSTOMER
                            && room.getBookingId() != null) {

                        BookingChatInfoResponse booking = bookingClient.getBookingChatInfo(room.getBookingId());

                        bookingCode = "#SO" + booking.getBookingId();
                        bookingStatus = booking.getBookingStatus();
                        serviceName = booking.getServiceName();
                        packageName = booking.getPackageName();
                        scheduledTime = booking.getScheduledTime();
                        bookingChatClosed = isBookingChatClosed(bookingStatus);
                    }

                    return MyChatRoomResponse.builder()
                            .roomId(room.getRoomId())
                            .roomType(room.getRoomType().name())
                            .roomName(
                                    room.getRoomType() == RoomType.BOOKING_STAFF_CUSTOMER
                                            ? bookingCode
                                            : targetDisplayName != null
                                                    ? targetDisplayName
                                                    : room.getRoomName())
                            .avatarUrl(targetAvatarUrl)
                            .roomAvatar(provider.getAvatarUrl())
                            .providerName(provider.getShopName())
                            .providerAvatarUrl(provider.getAvatarUrl())
                            .providerPhone(provider.getPhone())
                            .providerEmail(provider.getEmail())
                            .providerAddress(provider.getFullAddress())
                            .providerRatingAvg(provider.getRatingAvg())
                            .providerRatingCount(provider.getRatingCount())
                            .providerStatus(provider.getStatus())
                            .providerOpen(provider.getOpen())
                            .providerType(provider.getProviderType())
                            .providerDescription(provider.getDescription())
                            .providerServiceCategoryName(provider.getServiceCategoryName())
                            .lastMessage(lastMessageContent)
                            .lastMessageAt(
                                    lastMessage != null
                                            ? lastMessage.getCreatedAt()
                                            : room.getLastMessageAt())
                            .lastSenderId(
                                    lastMessage != null
                                            ? lastMessage.getSenderId()
                                            : null)
                            .targetUserId(targetUserId)
                            .targetStatus(
                                    targetUserId != null && presenceService.isOnline(targetUserId)
                                            ? "ONLINE"
                                            : "OFFLINE")
                            .targetLastActiveAt(
                                    targetUserId != null
                                            ? presenceService.getLastActiveAt(targetUserId)
                                            : null)
                            .targetDisplayName(targetDisplayName)
                            .targetAvatarUrl(targetAvatarUrl)
                            .bookingId(room.getBookingId())
                            .bookingCode(bookingCode)
                            .bookingStatus(bookingStatus)
                            .serviceName(serviceName)
                            .packageName(packageName)
                            .scheduledTime(scheduledTime)
                            .bookingChatClosed(bookingChatClosed)
                            .unreadCount(unreadCount.intValue())
                            .build();
                })
                .toList();
    }

    private Long countUnreadMessages(Long roomId, Long userId) {

        List<Message> messages = messageRepository
                .findByRoomIdAndIsDeletedFalseOrderByCreatedAtAsc(roomId)
                .stream()
                .filter(message -> !message.getSenderId().equals(userId))
                .toList();

        if (messages.isEmpty()) {
            return 0L;
        }

        List<Long> messageIds = messages.stream()
                .map(Message::getMessageId)
                .toList();

        long readCount = messageReadRepository
                .countByIdUserIdAndIdMessageIdIn(userId, messageIds);

        return messages.size() - readCount;
    }

    private void addMember(
            Long roomId,
            Long userId,
            MemberRole role,
            String displayName,
            String avatarUrl,
            Long providerId,
            Long employeeId) {

        var existingMember = chatRoomMemberRepository
                .findByRoomIdAndUserIdAndIsActiveTrue(roomId, userId);

        if (existingMember.isPresent()) {
            ChatRoomMember member = existingMember.get();

            member.setDisplayName(displayName);
            member.setAvatarUrl(avatarUrl);
            member.setProviderId(providerId);
            member.setEmployeeId(employeeId);

            chatRoomMemberRepository.save(member);
            return;
        }

        ChatRoomMember member = ChatRoomMember.builder()
                .roomId(roomId)
                .userId(userId)
                .memberRole(role)
                .displayName(displayName)
                .avatarUrl(avatarUrl)
                .providerId(providerId)
                .employeeId(employeeId)
                .isActive(true)
                .build();

        chatRoomMemberRepository.save(member);
    }

    private ChatRoomResponse toResponse(ChatRoom room) {
        String bookingCode = null;
        String bookingStatus = null;
        String serviceName = null;
        String packageName = null;
        LocalDateTime scheduledTime = null;
        Boolean bookingChatClosed = false;

        if (room.getRoomType() == RoomType.BOOKING_STAFF_CUSTOMER
                && room.getBookingId() != null) {

            BookingChatInfoResponse booking = bookingClient.getBookingChatInfo(room.getBookingId());

            bookingCode = "#SO" + booking.getBookingId();
            bookingStatus = booking.getBookingStatus();
            serviceName = booking.getServiceName();
            packageName = booking.getPackageName();
            scheduledTime = booking.getScheduledTime();
            bookingChatClosed = isBookingChatClosed(bookingStatus);
        }

        return ChatRoomResponse.builder()
                .roomId(room.getRoomId())
                .roomKey(room.getRoomKey())
                .roomType(room.getRoomType().name())
                .providerId(room.getProviderId())
                .bookingId(room.getBookingId())
                .customerId(room.getCustomerId())
                .staffUserId(room.getStaffUserId())
                .roomName(
                        room.getRoomType() == RoomType.BOOKING_STAFF_CUSTOMER
                                ? bookingCode
                                : room.getRoomName())
                .status(room.getStatus().name())
                .lastMessageAt(room.getLastMessageAt())

                .bookingCode(bookingCode)
                .bookingStatus(bookingStatus)
                .serviceName(serviceName)
                .packageName(packageName)
                .scheduledTime(scheduledTime)
                .bookingChatClosed(bookingChatClosed)

                .build();
    }
}
