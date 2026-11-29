package com.chat_service.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import com.chat_service.client.BookingClient;
import com.chat_service.client.ModerationClient;
import com.chat_service.dto.client.booking.BookingChatPermissionResponse;
import com.chat_service.dto.client.moderation.ChatModerationRequest;
import com.chat_service.dto.client.moderation.ChatModerationResponse;
import com.chat_service.dto.message.MessageAttachmentResponse;
import com.chat_service.dto.message.MessagePageResponse;
import com.chat_service.dto.message.MessageResponse;
import com.chat_service.dto.message.SendMessageRequest;
import com.chat_service.dto.websocket.ChatMessageEvent;
import com.chat_service.dto.websocket.ChatReadEvent;
import com.chat_service.dto.websocket.ChatRoomUpdateEvent;
import com.chat_service.entity.ChatRoom;
import com.chat_service.entity.ChatRoomMember;
import com.chat_service.entity.Message;
import com.chat_service.entity.MessageAttachment;
import com.chat_service.enums.ChatEventType;
import com.chat_service.enums.MessageType;
import com.chat_service.enums.ModerationStatus;
import com.chat_service.enums.RoomType;
import com.chat_service.repository.ChatRoomMemberRepository;
import com.chat_service.repository.ChatRoomRepository;
import com.chat_service.repository.MessageAttachmentRepository;
import com.chat_service.repository.MessageReadRepository;
import com.chat_service.repository.MessageRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class MessageService {
    /** Truy vấn tin nhắn, lịch sử và thống kê chưa đọc. */
    private final MessageRepository messageRepository;
    /** Truy vấn và lưu tệp đính kèm. */
    private final MessageAttachmentRepository messageAttachmentRepository;
    /** Truy cập phòng chat và phân trang theo thành viên. */
    private final ChatRoomRepository chatRoomRepository;
    /** Kiểm tra quyền thành viên và lấy thành viên theo lô. */
    private final ChatRoomMemberRepository chatRoomMemberRepository;
    /** Ghi nhận đã đọc bằng upsert nguyên tử. */
    private final MessageReadRepository messageReadRepository;
    /** Gọi Booking Service lấy trạng thái và kiểm tra quyền chat trực tiếp. */
    private final BookingClient bookingClient;
    /** Kiểm duyệt nội dung; không cache kết quả. */
    private final ModerationClient moderationClient;
    /** Phát sự kiện STOMP đến client. */
    private final SimpMessagingTemplate messagingTemplate;
    /*
     * ============================================================
     * CHAT FILE STORAGE
     * ============================================================
     *
     * uploadDir:
     * Thư mục vật lý dùng để lưu file.
     *
     * Local:
     * uploads/chat/images
     *
     * Kubernetes:
     * /data/chat/images
     *
     * uploadPublicPath:
     * Public URL được lưu vào database và trả về frontend.
     *
     * Ví dụ:
     * /uploads/chat/images
     * ============================================================
     */
    /** Thư mục vật lý lưu ảnh chat. */
    @Value("${chat.upload-dir}")
    private String uploadDir;
    /** Tiền tố URL công khai lưu trong DB, khác đường dẫn vật lý. */
    @Value("${chat.upload-public-path}")
    private String uploadPublicPath;
    /*
     * ============================================================
     * WEBSOCKET TOPIC
     * ============================================================
     *
     * Prefix chung cho toàn bộ topic của Chat Service.
     *
     * Ví dụ:
     *
     * /topic/chat
     *
     * Không hardcode /topic/chat trong business logic.
     * ============================================================
     */
    /** Tiền tố topic WebSocket lấy từ cấu hình. */
    @Value("${websocket.topic-prefix}")
    private String topicPrefix;

    /** Số tin nhắn mặc định mỗi trang (15). */
    @Value("${chat.performance.pagination.message-page-size:15}")
    private int messagePageSize;

    /** Giới hạn kích thước trang từ server. */
    @Value("${chat.performance.pagination.max-page-size:50}")
    private int maxPageSize;

    /** Giới hạn số ID mỗi lô truy vấn, không phải kích thước toàn bộ danh sách. */
    private static final int BATCH_SIZE = 50;

    /** Kiểm tra quyền, kiểm duyệt và lưu tin nhắn văn bản trong transaction. */
    @Transactional
    public MessageResponse sendMessage(
            SendMessageRequest request) {
        ChatRoom room = chatRoomRepository
                .findById(request.getRoomId())
                .orElseThrow(
                        () -> new RuntimeException(
                                "Không tìm thấy phòng chat"));
        ChatRoomMember sender = validateCanSendMessage(
                room,
                request.getSenderId());
        Message replyToMessage = resolveReplyMessage(
                room.getRoomId(),
                request.getReplyToMessageId());
        /*
         * ========================================================
         * MODERATION
         * ========================================================
         */
        ChatModerationResponse moderation = moderationClient.moderateChat(
                ChatModerationRequest.builder()
                        .roomId(room.getRoomId())
                        .senderId(request.getSenderId())
                        .content(request.getContent())
                        .build());
        ModerationStatus moderationStatus = resolveModerationStatus(
                moderation);
        /*
         * ========================================================
         * SAVE MESSAGE
         * ========================================================
         */
        Message message = Message.builder()
                .roomId(room.getRoomId())
                .senderId(request.getSenderId())
                .senderRole(sender.getMemberRole())
                .messageType(request.getMessageType())
                .content(request.getContent())
                .moderationStatus(moderationStatus)
                .replyToMessage(replyToMessage)
                .isDeleted(false)
                .build();
        Message savedMessage = messageRepository.save(
                message);
        room.setLastMessageAt(
                savedMessage.getCreatedAt());
        chatRoomRepository.save(
                room);
        return toResponse(
                savedMessage,
                sender);
    }

    // Legacy endpoint: preserve old response (including revoked messages).
    /** API lịch sử cũ: giữ kết quả đầy đủ để tương thích, ánh xạ theo lô. */
    @Transactional(readOnly = true)
    public List<MessageResponse> getRoomMessages(Long roomId, Long userId) {
        requireActiveMember(roomId, userId, "Bạn không có quyền xem phòng chat này");
        return toResponses(messageRepository.findByRoomIdOrderByCreatedAtAsc(roomId));
    }

    /** Kiểm tra quyền thành viên trực tiếp tại DB bằng EXISTS. */
    private void requireActiveMember(Long roomId, Long userId, String error) {
        if (!chatRoomMemberRepository.existsByRoomIdAndUserIdAndIsActiveTrue(roomId, userId)) {
            throw new RuntimeException(error);
        }
    }

    // Batch attachments and active sender/reply sender by IDs of the current batch.
    // Package-private: only used by services that already check room membership.
    /** Gom attachment và người gửi/reply theo lô, tránh N+1 Query. */
    List<MessageResponse> toResponses(List<Message> messages) {
        if (messages.isEmpty())
            return List.of();
        List<MessageResponse> result = new ArrayList<>(messages.size());
        for (int start = 0; start < messages.size(); start += BATCH_SIZE) {
            List<Message> batch = messages.subList(start, Math.min(start + BATCH_SIZE, messages.size()));
            List<Long> ids = batch.stream().map(Message::getMessageId).distinct().toList();
            Map<Long, List<MessageAttachmentResponse>> attachments = messageAttachmentRepository
                    .findByMessageIdIn(ids).stream()
                    .collect(Collectors.groupingBy(MessageAttachment::getMessageId,
                            Collectors.mapping(this::toAttachmentResponse, Collectors.toList())));

            Map<Long, Set<Long>> senderIdsByRoom = new HashMap<>();
            for (Message message : batch) {
                collectSender(senderIdsByRoom, message);
                Message reply = message.getReplyToMessage();
                if (reply != null)
                    collectSender(senderIdsByRoom, reply);
            }
            Map<Long, Map<Long, ChatRoomMember>> members = new HashMap<>();
            senderIdsByRoom.forEach((roomId, userIds) -> members.put(roomId,
                    chatRoomMemberRepository.findByRoomIdAndUserIdInAndIsActiveTrue(roomId, userIds)
                            .stream().collect(Collectors.toMap(ChatRoomMember::getUserId,
                                    Function.identity(), (first, second) -> first))));
            for (Message message : batch) {
                Message reply = message.getReplyToMessage();
                ChatRoomMember sender = members.getOrDefault(message.getRoomId(), Map.of())
                        .get(message.getSenderId());
                ChatRoomMember replySender = reply == null ? null
                        : members
                                .getOrDefault(reply.getRoomId(), Map.of()).get(reply.getSenderId());
                result.add(buildResponse(message, sender, replySender,
                        attachments.getOrDefault(message.getMessageId(), List.of())));
            }
        }
        return result;
    }

    /** Gom ID người gửi theo phòng để truy vấn hàng loạt. */
    private void collectSender(Map<Long, Set<Long>> ids, Message message) {
        ids.computeIfAbsent(message.getRoomId(), key -> new LinkedHashSet<>())
                .add(message.getSenderId());
    }

    /** Chuyển entity tệp đính kèm sang DTO. */
    private MessageAttachmentResponse toAttachmentResponse(MessageAttachment attachment) {
        return MessageAttachmentResponse.builder()
                .attachmentId(attachment.getAttachmentId())
                .fileUrl(attachment.getFileUrl())
                .fileType(attachment.getFileType())
                .fileName(attachment.getFileName())
                .fileSize(attachment.getFileSize())
                .build();
    }

    /** Ánh xạ một đối tượng sang DTO, giữ hợp đồng response cũ. */
    private MessageResponse toResponse(Message message, ChatRoomMember sender) {
        List<MessageAttachmentResponse> attachments = messageAttachmentRepository
                .findByMessageId(message.getMessageId()).stream()
                .map(this::toAttachmentResponse).toList();
        Message reply = message.getReplyToMessage();
        ChatRoomMember replySender = reply == null ? null
                : chatRoomMemberRepository
                        .findByRoomIdAndUserIdAndIsActiveTrue(reply.getRoomId(), reply.getSenderId())
                        .orElse(null);
        return buildResponse(message, sender, replySender, attachments);
    }

    /** Xây dựng DTO từ tin nhắn và dữ liệu đã lấy, không gọi repository. */
    private MessageResponse buildResponse(Message message, ChatRoomMember sender,
            ChatRoomMember replySender, List<MessageAttachmentResponse> attachments) {
        Message reply = message.getReplyToMessage();
        return MessageResponse.builder()
                .messageId(
                        message.getMessageId())
                .roomId(
                        message.getRoomId())
                .senderId(
                        message.getSenderId())
                .senderRole(
                        message.getSenderRole().name())
                .senderName(
                        sender != null
                                ? sender.getDisplayName()
                                : "Người dùng")
                .senderAvatar(
                        sender != null
                                ? sender.getAvatarUrl()
                                : null)
                .messageType(
                        message.getMessageType().name())
                .content(
                        message.getContent())
                .moderationStatus(
                        message.getModerationStatus().name())
                .isDeleted(
                        message.getIsDeleted())
                .createdAt(
                        message.getCreatedAt())
                .replyToMessageId(
                        reply != null
                                ? reply.getMessageId()
                                : null)
                .replyToSenderId(
                        reply != null
                                ? reply.getSenderId()
                                : null)
                .replyToSenderName(
                        replySender != null
                                ? replySender.getDisplayName()
                                : null)
                .replyToContent(
                        reply != null
                                ? reply.getContent()
                                : null)
                .replyToType(
                        reply != null
                                && reply.getMessageType() != null
                                        ? reply.getMessageType().name()
                                        : null)
                .replyToRevoked(
                        reply != null
                                ? reply.getIsDeleted()
                                : null)
                .attachments(
                        attachments)
                .build();
    }

    /**
     * Kiểm tra quyền, ghi hàng loạt bằng Atomic Upsert và phát sự kiện sau commit.
     */
    @Transactional
    public void markRoomAsRead(Long roomId, Long userId) {
        requireActiveMember(roomId, userId, "Bạn không có quyền đọc phòng chat này");
        // The composite primary key makes the upsert safe against duplicate requests.
        messageReadRepository.markRoomMessagesAsRead(roomId, userId);
        ChatReadEvent event = ChatReadEvent.builder()
                .roomId(roomId).userId(userId).readAt(LocalDateTime.now()).build();
        publishAfterCommit(topicPrefix + "/rooms/" + roomId + "/read", event);
    }

    /**
     * Chỉ phát sự kiện khi transaction commit thành công; không phát khi rollback.
     */
    private void publishAfterCommit(String destination, Object event) {
        Runnable publish = () -> {
            try {
                messagingTemplate.convertAndSend(destination, event);
            } catch (RuntimeException ex) {
                // Database commit has already succeeded; do not pretend it rolled back.
                log.warn("Chat WebSocket publish failed after commit: {}", ex.getClass().getSimpleName());
            }
        };
        if (TransactionSynchronizationManager.isSynchronizationActive()
                && TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    publish.run();
                }
            });
        } else {
            publish.run();
        }
    }

    /** Kiểm tra phòng, thành viên và quyền booking trực tiếp, không dùng cache. */
    private ChatRoomMember validateCanSendMessage(
            ChatRoom room,
            Long senderId) {
        if (room.getStatus() == null
                || !"ACTIVE".equals(
                        room.getStatus().name())) {
            throw new RuntimeException(
                    "Phòng chat không còn hoạt động");
        }
        ChatRoomMember sender = chatRoomMemberRepository
                .findByRoomIdAndUserIdAndIsActiveTrue(
                        room.getRoomId(),
                        senderId)
                .orElseThrow(
                        () -> new RuntimeException(
                                "Bạn không phải thành viên phòng chat này"));
        /*
         * Phòng booking chỉ cho phép chat khi
         * Booking Service xác nhận còn quyền chat.
         */
        if (room.getRoomType() == RoomType.BOOKING_STAFF_CUSTOMER) {
            BookingChatPermissionResponse permission = bookingClient.checkChatPermission(
                    room.getBookingId(),
                    room.getCustomerId(),
                    room.getStaffUserId());
            if (permission.getAllowed() == null
                    || !permission.getAllowed()) {
                throw new RuntimeException(
                        permission.getReason());
            }
        }
        return sender;
    }

    /** Kiểm tra, lưu ảnh, kiểm duyệt và ghi tin nhắn; dọn ảnh khi rollback. */
    @Transactional
    public MessageResponse sendImageMessage(
            Long roomId,
            Long senderId,
            Long replyToMessageId,
            List<MultipartFile> files) {
        ChatRoom room = chatRoomRepository
                .findById(roomId)
                .orElseThrow(
                        () -> new RuntimeException(
                                "Không tìm thấy phòng chat"));
        ChatRoomMember sender = validateCanSendMessage(
                room,
                senderId);
        if (files == null
                || files.isEmpty()) {
            throw new RuntimeException(
                    "Vui lòng chọn ít nhất một ảnh");
        }
        Message replyToMessage = resolveReplyMessage(
                room.getRoomId(),
                replyToMessageId);
        // Validate all files before any write, preserving the existing MIME rule.
        for (MultipartFile file : files) {
            if (!file.isEmpty() && (file.getContentType() == null
                    || !file.getContentType().startsWith("image/"))) {
                throw new RuntimeException("Chỉ cho phép upload ảnh");
            }
        }
        List<String> uploadedImageUrls = new ArrayList<>();
        // Remove files if the enclosing DB transaction rolls back.
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCompletion(int status) {
                    if (status == STATUS_ROLLED_BACK)
                        deleteUploadedFiles(uploadedImageUrls);
                }
            });
        }
        List<MultipartFile> validFiles = new ArrayList<>();
        /*
         * ========================================================
         * SAVE IMAGE FILES
         * ========================================================
         */
        for (MultipartFile file : files) {
            if (file.isEmpty()) {
                continue;
            }
            String fileType = file.getContentType();
            if (fileType == null
                    || !fileType.startsWith("image/")) {
                throw new RuntimeException(
                        "Chỉ cho phép upload ảnh");
            }
            validFiles.add(
                    file);
            String originalName = file.getOriginalFilename();
            String safeName = originalName == null
                    ? "image"
                    : originalName.replaceAll(
                            "[^a-zA-Z0-9._-]",
                            "_");
            String storedName = UUID.randomUUID()
                    + "_"
                    + safeName;
            try {
                /*
                 * ====================================================
                 * PHYSICAL STORAGE
                 * ====================================================
                 *
                 * Local:
                 *
                 * uploads/chat/images
                 *
                 * Kubernetes:
                 *
                 * /data/chat/images
                 */
                Path folderPath = Paths.get(
                        uploadDir);
                Files.createDirectories(
                        folderPath);
                Path filePath = folderPath.resolve(
                        storedName);
                try (InputStream input = file.getInputStream()) {
                    Files.copy(input, filePath, StandardCopyOption.REPLACE_EXISTING);
                } catch (IOException e) {
                    Files.deleteIfExists(filePath);
                    throw e;
                }
                /*
                 * ====================================================
                 * PUBLIC URL
                 * ====================================================
                 *
                 * Không dùng uploadDir để tạo URL.
                 *
                 * Ví dụ:
                 *
                 * /uploads/chat/images/abc.jpg
                 */
                String fileUrl = uploadPublicPath
                        + "/"
                        + storedName;
                uploadedImageUrls.add(
                        fileUrl);
            } catch (IOException e) {
                deleteUploadedFiles(
                        uploadedImageUrls);
                throw new RuntimeException(
                        "Upload ảnh thất bại");
            }
        }
        if (uploadedImageUrls.isEmpty()) {
            throw new RuntimeException(
                    "Vui lòng chọn ít nhất một ảnh hợp lệ");
        }
        /*
         * ========================================================
         * MODERATE IMAGES
         * ========================================================
         */
        ChatModerationResponse moderation;
        try {
            moderation = moderationClient.moderateChat(
                    ChatModerationRequest.builder()
                            .roomId(
                                    room.getRoomId())
                            .senderId(
                                    senderId)
                            .imageUrls(
                                    uploadedImageUrls)
                            .build());
        } catch (Exception e) {
            deleteUploadedFiles(
                    uploadedImageUrls);
            throw new RuntimeException(
                    "Không thể kiểm duyệt ảnh chat");
        }
        ModerationStatus moderationStatus;
        try {
            moderationStatus = resolveModerationStatus(
                    moderation);
        } catch (RuntimeException e) {
            deleteUploadedFiles(
                    uploadedImageUrls);
            throw e;
        }
        /*
         * ========================================================
         * SAVE IMAGE MESSAGE
         * ========================================================
         */
        Message message = Message.builder()
                .roomId(
                        room.getRoomId())
                .senderId(
                        senderId)
                .senderRole(
                        sender.getMemberRole())
                .messageType(
                        MessageType.IMAGE)
                .content(
                        null)
                .replyToMessage(
                        replyToMessage)
                .moderationStatus(
                        moderationStatus)
                .isDeleted(
                        false)
                .build();
        Message savedMessage = messageRepository.save(
                message);
        /*
         * ========================================================
         * SAVE ATTACHMENTS
         * ========================================================
         */
        List<MessageAttachmentResponse> savedAttachments = new ArrayList<>();
        for (int i = 0; i < uploadedImageUrls.size(); i++) {
            MultipartFile file = validFiles.get(i);
            String fileUrl = uploadedImageUrls.get(i);
            MessageAttachment attachment = MessageAttachment.builder()
                    .messageId(
                            savedMessage.getMessageId())
                    .fileUrl(
                            fileUrl)
                    .fileType(
                            file.getContentType())
                    .fileName(
                            file.getOriginalFilename())
                    .fileSize(
                            file.getSize())
                    .build();
            savedAttachments.add(toAttachmentResponse(messageAttachmentRepository.save(attachment)));
        }
        /*
         * ========================================================
         * UPDATE ROOM
         * ========================================================
         */
        room.setLastMessageAt(
                LocalDateTime.now());
        chatRoomRepository.save(
                room);
        ChatRoomMember replySender = replyToMessage == null ? null
                : chatRoomMemberRepository
                        .findByRoomIdAndUserIdAndIsActiveTrue(replyToMessage.getRoomId(), replyToMessage.getSenderId())
                        .orElse(null);
        MessageResponse response = buildResponse(savedMessage, sender, replySender, savedAttachments);
        /*
         * ========================================================
         * BROADCAST MESSAGE
         * ========================================================
         */
        ChatMessageEvent event = ChatMessageEvent.builder()
                .eventType(
                        ChatEventType.NEW_MESSAGE)
                .message(
                        response)
                .build();
        publishAfterCommit(
                topicPrefix
                        + "/rooms/"
                        + roomId,
                event);
        /*
         * ========================================================
         * UPDATE ROOM LIST
         * ========================================================
         */
        ChatRoomUpdateEvent roomUpdateEvent = ChatRoomUpdateEvent.builder()
                .roomId(
                        roomId)
                .senderId(
                        response.getSenderId())
                .lastMessage(
                        "[Hình ảnh]")
                .lastMessageAt(
                        response.getCreatedAt())
                .messageType(
                        response.getMessageType())
                .build();
        List<ChatRoomMember> members = chatRoomMemberRepository
                .findByRoomId(
                        roomId);
        for (ChatRoomMember member : members) {
            if (Boolean.FALSE.equals(
                    member.getIsActive())) {
                continue;
            }
            publishAfterCommit(
                    topicPrefix
                            + "/users/"
                            + member.getUserId()
                            + "/rooms",
                    roomUpdateEvent);
        }
        return response;
    }

    /**
     * Thu hồi tin của chính người gửi trong thời hạn hiện tại và phát sự kiện sau
     * commit.
     */
    @Transactional
    public MessageResponse revokeMessage(
            Long messageId,
            Long userId) {
        Message message = messageRepository
                .findById(
                        messageId)
                .orElseThrow(
                        () -> new RuntimeException(
                                "Không tìm thấy tin nhắn"));
        if (!message.getSenderId()
                .equals(userId)) {
            throw new RuntimeException(
                    "Bạn chỉ có thể thu hồi tin nhắn của chính mình");
        }
        /*
         * Chỉ cho phép thu hồi trong vòng 5 phút.
         */
        if (message.getCreatedAt()
                .plusMinutes(5)
                .isBefore(
                        LocalDateTime.now())) {
            throw new RuntimeException(
                    "Tin nhắn chỉ có thể thu hồi trong vòng 5 phút");
        }
        ChatRoomMember sender = chatRoomMemberRepository
                .findByRoomIdAndUserIdAndIsActiveTrue(
                        message.getRoomId(),
                        userId)
                .orElse(null);
        message.setIsDeleted(
                true);
        message.setContent(
                "Tin nhắn đã được thu hồi");
        Message savedMessage = messageRepository.save(
                message);
        MessageResponse response = toResponse(
                savedMessage,
                sender);
        /*
         * ========================================================
         * BROADCAST REVOKED MESSAGE
         * ========================================================
         */
        ChatMessageEvent event = ChatMessageEvent.builder()
                .eventType(
                        ChatEventType.REVOKED_MESSAGE)
                .message(
                        response)
                .build();
        publishAfterCommit(
                topicPrefix
                        + "/rooms/"
                        + message.getRoomId(),
                event);
        /*
         * ========================================================
         * UPDATE ROOM LIST
         * ========================================================
         */
        ChatRoomUpdateEvent roomUpdateEvent = ChatRoomUpdateEvent.builder()
                .roomId(
                        message.getRoomId())
                .senderId(
                        response.getSenderId())
                .lastMessage(
                        "Tin nhắn đã được thu hồi")
                .lastMessageAt(
                        response.getCreatedAt())
                .messageType(
                        response.getMessageType())
                .build();
        List<ChatRoomMember> members = chatRoomMemberRepository
                .findByRoomId(
                        message.getRoomId());
        for (ChatRoomMember member : members) {
            if (Boolean.FALSE.equals(
                    member.getIsActive())) {
                continue;
            }
            publishAfterCommit(
                    topicPrefix
                            + "/users/"
                            + member.getUserId()
                            + "/rooms",
                    roomUpdateEvent);
        }
        return response;
    }

    /** Giữ method tương thích cũ, chuyển tiếp sang nghiệp vụ thu hồi. */
    @Transactional
    public void deleteMessage(
            Long messageId,
            Long userId) {
        revokeMessage(
                messageId,
                userId);
    }

    /** Kiểm tra tin nhắn được trả lời tồn tại và thuộc đúng phòng. */
    private Message resolveReplyMessage(
            Long roomId,
            Long replyToMessageId) {
        if (replyToMessageId == null) {
            return null;
        }
        Message replyMessage = messageRepository
                .findById(
                        replyToMessageId)
                .orElseThrow(
                        () -> new RuntimeException(
                                "Không tìm thấy tin nhắn được trả lời"));
        if (!replyMessage.getRoomId()
                .equals(roomId)) {
            throw new RuntimeException(
                    "Không thể trả lời tin nhắn thuộc phòng khác");
        }
        return replyMessage;
    }

    /** Giữ mapper công khai cũ để tương thích các nơi gọi hiện tại. */
    public MessageResponse toResponseForSearch(
            Message message,
            ChatRoomMember sender) {
        return toResponse(
                message,
                sender);
    }

    /** Lấy lịch sử bằng cursor messageId; lấy thêm một dòng để xác định hasMore. */
    @Transactional(readOnly = true)
    public MessagePageResponse getRoomMessagesPage(Long roomId, Long userId,
            Long beforeMessageId, Integer size) {
        requireActiveMember(roomId, userId, "Bạn không có quyền xem phòng chat này");
        int requested = size == null || size <= 0 ? messagePageSize : size;
        int limit = Math.min(requested, maxPageSize);
        Pageable pageable = PageRequest.of(0, limit + 1);
        List<Message> rawMessages = beforeMessageId == null
                ? messageRepository.findByRoomIdAndIsDeletedFalseOrderByMessageIdDesc(roomId, pageable)
                : messageRepository.findByRoomIdAndIsDeletedFalseAndMessageIdLessThanOrderByMessageIdDesc(
                        roomId, beforeMessageId, pageable);
        boolean hasMore = rawMessages.size() > limit;
        List<Message> pageMessages = rawMessages.stream().limit(limit)
                .sorted((a, b) -> a.getMessageId().compareTo(b.getMessageId())).toList();
        Long nextBeforeMessageId = pageMessages.isEmpty() ? null : pageMessages.get(0).getMessageId();
        return MessagePageResponse.builder().messages(toResponses(pageMessages))
                .hasMore(hasMore).nextBeforeMessageId(nextBeforeMessageId).build();
    }

    /**
     * Chuyển kết quả kiểm duyệt thành trạng thái tin, từ chối nếu không được phép.
     */
    private ModerationStatus resolveModerationStatus(
            ChatModerationResponse moderation) {
        if (moderation == null
                || moderation.getAllowed() == null
                || !moderation.getAllowed()) {
            throw new RuntimeException(
                    "Nội dung chat vi phạm tiêu chuẩn cộng đồng");
        }
        if ("FLAGGED".equalsIgnoreCase(
                moderation.getDecision())) {
            return ModerationStatus.FLAGGED;
        }
        return ModerationStatus.APPROVED;
    }

    /*
     * ============================================================
     * DELETE UPLOADED FILES
     * ============================================================
     *
     * Public URL:
     *
     * /uploads/chat/images/abc.jpg
     *
     * Filesystem:
     *
     * Local:
     * uploads/chat/images/abc.jpg
     *
     * Kubernetes:
     * /data/chat/images/abc.jpg
     *
     * Không dùng public URL làm filesystem path.
     * ============================================================
     */
    /** Dọn tệp vật lý theo tên tệp lấy từ URL đã tạo. */
    private void deleteUploadedFiles(
            List<String> fileUrls) {
        if (fileUrls == null
                || fileUrls.isEmpty()) {
            return;
        }
        for (String fileUrl : fileUrls) {
            try {
                /*
                 * Chỉ lấy filename cuối cùng từ public URL.
                 *
                 * Ví dụ:
                 *
                 * /uploads/chat/images/abc.jpg
                 *
                 * ->
                 *
                 * abc.jpg
                 */
                String fileName = Paths.get(
                        fileUrl)
                        .getFileName()
                        .toString();
                /*
                 * Resolve filename với storage directory thật.
                 */
                Path filePath = Paths.get(
                        uploadDir)
                        .resolve(
                                fileName);
                Files.deleteIfExists(
                        filePath);
            } catch (IOException ignored) {
            }
        }
    }
}
