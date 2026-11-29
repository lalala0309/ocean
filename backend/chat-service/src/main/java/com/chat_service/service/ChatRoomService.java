package com.chat_service.service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.Executor;
import java.util.concurrent.RejectedExecutionException;
import java.util.function.Function;
import java.util.function.Supplier;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Slice;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;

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
import com.chat_service.dto.room.MyChatRoomPageResponse;
import com.chat_service.dto.room.MyChatRoomResponse;
import com.chat_service.entity.ChatRoom;
import com.chat_service.entity.ChatRoomMember;
import com.chat_service.entity.Message;
import com.chat_service.enums.MemberRole;
import com.chat_service.enums.RoomStatus;
import com.chat_service.enums.RoomType;
import com.chat_service.repository.ChatRoomMemberRepository;
import com.chat_service.repository.ChatRoomRepository;
import com.chat_service.repository.MessageRepository;

import jakarta.annotation.Resource;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ChatRoomService {
    /** Truy cập phòng chat và phân trang theo thành viên. */
    private final ChatRoomRepository chatRoomRepository;
    /** Kiểm tra quyền thành viên và lấy thành viên theo lô. */
    private final ChatRoomMemberRepository chatRoomMemberRepository;
    /** Truy vấn tin nhắn, lịch sử và thống kê chưa đọc. */
    private final MessageRepository messageRepository;
    /** Gọi Auth Service lấy thông tin người dùng trực tiếp. */
    private final AuthClient authClient;
    /** Gọi Provider Service lấy thông tin nhà cung cấp và nhân viên. */
    private final ProviderClient providerClient;
    /** Gọi Booking Service lấy trạng thái và kiểm tra quyền chat trực tiếp. */
    private final BookingClient bookingClient;
    /** Đọc trạng thái trực tuyến trong Pod hiện tại. */
    private final PresenceService presenceService;
    /** Cache thông tin hiển thị tối thiểu, không dùng cho phân quyền. */
    private final ChatReferenceCacheService referenceCache;
    /** Tạo transaction rõ ràng cho luồng tự đồng bộ phòng nhân viên. */
    private final TransactionTemplate transactionTemplate;

    /** Số phòng mặc định mỗi trang (20). */
    @Value("${chat.performance.pagination.room-page-size:20}")
    private int roomPageSize;

    /** Giới hạn kích thước trang từ server. */
    @Value("${chat.performance.pagination.max-page-size:50}")
    private int maxPageSize;

    /** Executor có giới hạn dành cho lời gọi Feign độc lập. */
    @Resource(name = "chatFeignExecutor")
    private Executor chatFeignExecutor;

    // Enable only after verifying that all Feign authentication context is
    // propagated.
    /** Cờ bật xử lý song song; mặc định tắt đến khi xác minh xác thực. */
    @Value("${chat.performance.executor.parallel-enabled:false}")
    private boolean parallelEnabled;

    /** Giới hạn số ID mỗi lô truy vấn, không phải kích thước toàn bộ danh sách. */
    private static final int BATCH_SIZE = 50;

    /** Tạo hoặc mở phòng nội bộ tổ chức, giữ nguyên điều kiện loại provider. */
    @Transactional
    public ChatRoomResponse createOrOpenInternalStore(CreateInternalStoreRoomRequest request) {
        ProviderChatInfoResponse provider = providerClient.getProviderChatInfo(request.getProviderId());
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

    /** Tạo hoặc mở phòng cửa hàng và khách hàng. */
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

    /** Tạo hoặc mở phòng chủ cửa hàng và nhân viên. */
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

    /** Xác định booking đã đóng chat theo các trạng thái nghiệp vụ cũ. */
    private boolean isBookingChatClosed(String status) {
        if (status == null)
            return false;
        return status.equalsIgnoreCase("COMPLETED")
                || status.equalsIgnoreCase("CANCELLED")
                || status.equalsIgnoreCase("REJECTED");
    }

    /** Tạo hoặc mở phòng theo booking và nhân viên được phân công. */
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
        return toResponse(room, booking);
    }

    /**
     * Đồng bộ phòng nhân viên còn thiếu; kiểm tra khóa phòng theo lô trước khi tạo.
     */
    private void ensureOwnerStaffRooms(Long ownerUserId) {
        ProviderChatInfoResponse provider;
        try {
            provider = providerClient.getProviderByOwnerUserId(ownerUserId);
        } catch (Exception e) {
            return;
        }
        if (!"ORGANIZATION".equals(provider.getProviderType()))
            return;
        List<ProviderEmployeeChatInfoResponse> employees = providerClient
                .getProviderEmployees(provider.getProviderId()).stream()
                .filter(employee -> !Boolean.FALSE.equals(employee.getActive())).toList();
        // Only create missing rooms; no repeated provider/auth/employee Feign for
        // existing rooms.
        for (int start = 0; start < employees.size(); start += BATCH_SIZE) {
            List<ProviderEmployeeChatInfoResponse> batch = employees.subList(start,
                    Math.min(start + BATCH_SIZE, employees.size()));
            List<String> keys = batch.stream().map(employee -> ownerStaffKey(provider, employee.getUserId()))
                    .distinct().toList();
            Set<String> existing = chatRoomRepository.findByRoomKeyIn(keys).stream()
                    .map(ChatRoom::getRoomKey).collect(Collectors.toSet());
            for (ProviderEmployeeChatInfoResponse employee : batch) {
                String key = ownerStaffKey(provider, employee.getUserId());
                if (existing.contains(key))
                    continue;
                CreateOwnerStaffRoomRequest request = new CreateOwnerStaffRoomRequest();
                request.setProviderId(provider.getProviderId());
                request.setOwnerUserId(ownerUserId);
                request.setStaffUserId(employee.getUserId());
                request.setEmployeeId(employee.getEmployeeId());
                // Self-invocation bypasses @Transactional; explicitly start transaction.
                transactionTemplate.execute(status -> createOrOpenOwnerStaff(request));
                existing.add(key);
            }
        }
    }

    /** Tạo khóa phòng ổn định theo quy ước hiện tại. */
    private String ownerStaffKey(ProviderChatInfoResponse provider, Long staffUserId) {
        return "OWNER_STAFF:" + provider.getProviderId() + ":" + staffUserId;
    }

    // Keep legacy return contract and existing membership order.
    // New frontend should use getMyRoomsPage instead.
    /**
     * API tương thích cũ: trả toàn bộ phòng nhưng enrich theo lô; ưu tiên API phân
     * trang mới.
     */
    public List<MyChatRoomResponse> getMyRooms(Long userId) {
        ensureOwnerStaffRooms(userId);
        List<Long> roomIds = chatRoomMemberRepository.findByUserIdAndIsActiveTrue(userId)
                .stream().map(ChatRoomMember::getRoomId).toList();
        List<MyChatRoomResponse> result = new ArrayList<>(roomIds.size());
        RoomLookups lookups = new RoomLookups();
        for (int start = 0; start < roomIds.size(); start += BATCH_SIZE) {
            List<Long> ids = roomIds.subList(start, Math.min(start + BATCH_SIZE, roomIds.size()));
            Map<Long, ChatRoom> rooms = chatRoomRepository.findAllById(ids).stream()
                    .collect(Collectors.toMap(ChatRoom::getRoomId, Function.identity()));
            List<ChatRoom> ordered = ids.stream().map(id -> {
                ChatRoom room = rooms.get(id);
                if (room == null)
                    throw new RuntimeException("Không tìm thấy phòng chat");
                return room;
            }).toList();
            result.addAll(enrichRooms(ordered, userId, lookups));
        }
        return result;
    }

    /** Lấy một trang phòng tại DB bằng Slice, không chạy COUNT tổng. */
    public MyChatRoomPageResponse getMyRoomsPage(Long userId, Integer page, Integer size) {
        int pageNumber = page == null || page < 0 ? 0 : page;
        int requested = size == null || size <= 0 ? roomPageSize : size;
        int limit = Math.min(requested, maxPageSize);
        if (pageNumber == 0)
            ensureOwnerStaffRooms(userId);
        Slice<ChatRoom> slice = chatRoomRepository.findActiveMemberRooms(userId,
                PageRequest.of(pageNumber, limit));
        return MyChatRoomPageResponse.builder()
                .rooms(enrichRooms(slice.getContent(), userId, new RoomLookups()))
                .page(pageNumber).size(limit).hasMore(slice.hasNext()).build();
    }

    /** Bộ nhớ tạm theo request để loại bỏ Feign trùng lặp. */
    private static final class RoomLookups {
        // Provider theo ID, không chia sẻ giữa request.
        final Map<Long, ProviderChatInfoResponse> providers = new HashMap<>();
        // Booking theo ID, luôn đọc mới ở mỗi request.
        final Map<Long, BookingChatInfoResponse> bookings = new HashMap<>();
        // Hồ sơ hiển thị theo ID.
        final Map<Long, ChatReferenceCacheService.UserDisplay> users = new HashMap<>();
    }

    /** Gom truy vấn tin cuối, đối thoại và số chưa đọc theo ID phòng. */
    private List<MyChatRoomResponse> enrichRooms(List<ChatRoom> rooms, Long userId, RoomLookups lookups) {
        if (rooms.isEmpty())
            return List.of();
        List<Long> roomIds = rooms.stream().map(ChatRoom::getRoomId).toList();
        Map<Long, Message> latest = messageRepository.findLatestMessagesByRoomIds(roomIds).stream()
                .collect(Collectors.toMap(Message::getRoomId, Function.identity()));
        Map<Long, Long> unread = messageRepository.countUnreadMessagesByRoomIds(roomIds, userId).stream()
                .collect(Collectors.toMap(MessageRepository.UnreadCountProjection::getRoomId,
                        MessageRepository.UnreadCountProjection::getUnreadCount));
        Map<Long, Long> targets = chatRoomMemberRepository.findFirstOtherMemberByRoomIds(roomIds, userId)
                .stream().collect(Collectors.toMap(ChatRoomMember::getRoomId, ChatRoomMember::getUserId));

        if (parallelEnabled) {
            loadReferencesParallel(rooms, userId, targets, lookups);
        } else {
            loadReferencesSequential(rooms, userId, targets, lookups);
        }
        return rooms.stream().map(room -> buildMyRoom(room, latest.get(room.getRoomId()),
                unread.getOrDefault(room.getRoomId(), 0L), targets.get(room.getRoomId()), lookups)).toList();
    }

    /** Gọi Feign tuần tự và loại trùng ID trong request. */
    private void loadReferencesSequential(List<ChatRoom> rooms, Long userId,
            Map<Long, Long> targets, RoomLookups lookups) {
        // Deduplicate live lookups within this request; do not cache booking/provider
        // state across requests.
        for (ChatRoom room : rooms) {
            lookups.providers.computeIfAbsent(room.getProviderId(), providerClient::getProviderChatInfo);
            if (room.getRoomType() == RoomType.BOOKING_STAFF_CUSTOMER && room.getBookingId() != null) {
                lookups.bookings.computeIfAbsent(room.getBookingId(), bookingClient::getBookingChatInfo);
            }
            Long target = targets.get(room.getRoomId());
            if (target != null && !lookups.users.containsKey(target)) {
                try {
                    lookups.users.put(target, referenceCache.getUserDisplay(userId, target));
                } catch (Exception ignored) {
                    // Preserve existing fallback, without caching failures across requests.
                    lookups.users.put(target, null);
                }
            }
        }
    }

    /** Gọi các Feign độc lập song song; chỉ truyền ID, không truyền JPA Entity. */
    private void loadReferencesParallel(List<ChatRoom> rooms, Long userId,
            Map<Long, Long> targets, RoomLookups lookups) {
        Map<Long, CompletableFuture<ProviderChatInfoResponse>> providers = new HashMap<>();
        Map<Long, CompletableFuture<BookingChatInfoResponse>> bookings = new HashMap<>();
        Map<Long, CompletableFuture<ChatReferenceCacheService.UserDisplay>> users = new HashMap<>();
        for (ChatRoom room : rooms) {
            Long providerId = room.getProviderId();
            if (!lookups.providers.containsKey(providerId)) {
                providers.computeIfAbsent(providerId, id -> submitLookup(() -> providerClient.getProviderChatInfo(id)));
            }
            Long bookingId = room.getBookingId();
            if (room.getRoomType() == RoomType.BOOKING_STAFF_CUSTOMER && bookingId != null
                    && !lookups.bookings.containsKey(bookingId)) {
                bookings.computeIfAbsent(bookingId, id -> submitLookup(() -> bookingClient.getBookingChatInfo(id)));
            }
            Long target = targets.get(room.getRoomId());
            if (target != null && !lookups.users.containsKey(target)) {
                users.computeIfAbsent(target, id -> submitLookup(() -> {
                    try {
                        return referenceCache.getUserDisplay(userId, id);
                    } catch (Exception ignored) {
                        return null;
                    }
                }));
            }
        }
        List<CompletableFuture<?>> pending = new ArrayList<>();
        pending.addAll(providers.values());
        pending.addAll(bookings.values());
        pending.addAll(users.values());
        try {
            // Wait for every scheduled request before leaving the caller's request scope.
            CompletableFuture.allOf(pending.toArray(CompletableFuture<?>[]::new)).join();
        } catch (CompletionException ex) {
            if (ex.getCause() instanceof RuntimeException runtime)
                throw runtime;
            if (ex.getCause() instanceof Error error)
                throw error;
            throw ex;
        }
        providers.forEach((id, future) -> lookups.providers.put(id, future.join()));
        bookings.forEach((id, future) -> lookups.bookings.put(id, future.join()));
        users.forEach((id, future) -> lookups.users.put(id, future.join()));
    }

    /**
     * Đưa tác vụ vào executor giới hạn; xử lý quá tải và khôi phục request context.
     */
    private <T> CompletableFuture<T> submitLookup(Supplier<T> supplier) {
        // Pass only scalar IDs to tasks. Never propagate a JPA transaction or Session.
        RequestAttributes captured = RequestContextHolder.getRequestAttributes();
        try {
            return CompletableFuture.supplyAsync(() -> {
                RequestAttributes previous = RequestContextHolder.getRequestAttributes();
                try {
                    if (captured == null)
                        RequestContextHolder.resetRequestAttributes();
                    else
                        RequestContextHolder.setRequestAttributes(captured, false);
                    return supplier.get();
                } finally {
                    if (previous == null)
                        RequestContextHolder.resetRequestAttributes();
                    else
                        RequestContextHolder.setRequestAttributes(previous, false);
                }
            }, chatFeignExecutor);
        } catch (RejectedExecutionException ex) {
            // Bounded pool is saturated: degrade to caller-thread execution, no extra
            // threads.
            try {
                return CompletableFuture.completedFuture(supplier.get());
            } catch (RuntimeException failure) {
                return CompletableFuture.failedFuture(failure);
            }
        }
    }

    /**
     * Ánh xạ dữ liệu đã gom thành response phòng chat, không truy vấn SQL trong
     * mapper.
     */
    private MyChatRoomResponse buildMyRoom(ChatRoom room, Message lastMessage, Long unreadCount,
            Long targetUserId, RoomLookups lookups) {
        String lastMessageContent = lastMessage == null ? null
                : lastMessage.getMessageType() != null && "IMAGE".equals(lastMessage.getMessageType().name())
                        ? "[Hình ảnh]"
                        : lastMessage.getContent();
        ChatReferenceCacheService.UserDisplay target = lookups.users.get(targetUserId);
        String targetDisplayName = target == null ? null : target.fullName();
        String targetAvatarUrl = target == null ? null : target.avatarUrl();
        ProviderChatInfoResponse provider = lookups.providers.get(room.getProviderId());
        String bookingCode = null;
        String bookingStatus = null;
        String serviceName = null;
        String packageName = null;
        LocalDateTime scheduledTime = null;
        Boolean bookingChatClosed = false;
        if (room.getRoomType() == RoomType.BOOKING_STAFF_CUSTOMER && room.getBookingId() != null) {
            BookingChatInfoResponse booking = lookups.bookings.get(room.getBookingId());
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
    }

    /** Thêm hoặc cập nhật thành viên theo logic hiện tại. */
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

    /** Ánh xạ một đối tượng sang DTO, giữ hợp đồng response cũ. */
    private ChatRoomResponse toResponse(ChatRoom room) {
        return toResponse(room, null);
    }

    /** Ánh xạ một đối tượng sang DTO, giữ hợp đồng response cũ. */
    private ChatRoomResponse toResponse(ChatRoom room, BookingChatInfoResponse knownBooking) {
        String bookingCode = null;
        String bookingStatus = null;
        String serviceName = null;
        String packageName = null;
        LocalDateTime scheduledTime = null;
        Boolean bookingChatClosed = false;
        if (room.getRoomType() == RoomType.BOOKING_STAFF_CUSTOMER
                && room.getBookingId() != null) {
            BookingChatInfoResponse booking = knownBooking != null ? knownBooking
                    : bookingClient.getBookingChatInfo(room.getBookingId());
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
