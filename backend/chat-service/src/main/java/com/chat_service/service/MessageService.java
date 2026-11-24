package com.chat_service.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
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
import com.chat_service.entity.MessageRead;
import com.chat_service.entity.MessageReadId;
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

@Service
@RequiredArgsConstructor
public class MessageService {

    private final MessageRepository messageRepository;
    private final MessageAttachmentRepository messageAttachmentRepository;
    private final ChatRoomRepository chatRoomRepository;
    private final ChatRoomMemberRepository chatRoomMemberRepository;
    private final MessageReadRepository messageReadRepository;

    private final BookingClient bookingClient;
    private final ModerationClient moderationClient;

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

    @Value("${chat.upload-dir}")
    private String uploadDir;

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

    @Value("${websocket.topic-prefix}")
    private String topicPrefix;

    /*
     * ============================================================
     * SEND TEXT MESSAGE
     * ============================================================
     */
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

    /*
     * ============================================================
     * GET ROOM MESSAGES
     * ============================================================
     */
    public List<MessageResponse> getRoomMessages(
            Long roomId,
            Long userId) {

        chatRoomMemberRepository
                .findByRoomIdAndUserIdAndIsActiveTrue(
                        roomId,
                        userId)
                .orElseThrow(
                        () -> new RuntimeException(
                                "Bạn không có quyền xem phòng chat này"));

        return messageRepository
                .findByRoomIdOrderByCreatedAtAsc(
                        roomId)
                .stream()
                .map(
                        message -> {

                            ChatRoomMember sender = chatRoomMemberRepository
                                    .findByRoomIdAndUserIdAndIsActiveTrue(
                                            roomId,
                                            message.getSenderId())
                                    .orElse(null);

                            return toResponse(
                                    message,
                                    sender);
                        })
                .toList();
    }

    /*
     * ============================================================
     * MAP MESSAGE RESPONSE
     * ============================================================
     */
    private MessageResponse toResponse(
            Message message,
            ChatRoomMember sender) {

        List<MessageAttachmentResponse> attachments = messageAttachmentRepository
                .findByMessageId(
                        message.getMessageId())
                .stream()
                .map(
                        attachment -> MessageAttachmentResponse
                                .builder()
                                .attachmentId(
                                        attachment.getAttachmentId())
                                .fileUrl(
                                        attachment.getFileUrl())
                                .fileType(
                                        attachment.getFileType())
                                .fileName(
                                        attachment.getFileName())
                                .fileSize(
                                        attachment.getFileSize())
                                .build())
                .toList();

        Message reply = message.getReplyToMessage();

        ChatRoomMember replySender = null;

        if (reply != null) {

            replySender = chatRoomMemberRepository
                    .findByRoomIdAndUserIdAndIsActiveTrue(
                            reply.getRoomId(),
                            reply.getSenderId())
                    .orElse(null);
        }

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

    /*
     * ============================================================
     * MARK ROOM AS READ
     * ============================================================
     */
    @Transactional
    public void markRoomAsRead(
            Long roomId,
            Long userId) {

        chatRoomMemberRepository
                .findByRoomIdAndUserIdAndIsActiveTrue(
                        roomId,
                        userId)
                .orElseThrow(
                        () -> new RuntimeException(
                                "Bạn không có quyền đọc phòng chat này"));

        List<Message> messages = messageRepository
                .findByRoomIdAndIsDeletedFalseOrderByCreatedAtAsc(
                        roomId);

        for (Message message : messages) {

            if (message.getSenderId()
                    .equals(userId)) {
                continue;
            }

            boolean alreadyRead = messageReadRepository
                    .existsByIdMessageIdAndIdUserId(
                            message.getMessageId(),
                            userId);

            if (alreadyRead) {
                continue;
            }

            MessageRead read = MessageRead.builder()
                    .id(
                            new MessageReadId(
                                    message.getMessageId(),
                                    userId))
                    .build();

            messageReadRepository.save(
                    read);
        }

        ChatReadEvent event = ChatReadEvent.builder()
                .roomId(roomId)
                .userId(userId)
                .readAt(LocalDateTime.now())
                .build();

        /*
         * Không hardcode /topic/chat.
         */
        messagingTemplate.convertAndSend(
                topicPrefix
                        + "/rooms/"
                        + roomId
                        + "/read",
                event);
    }

    /*
     * ============================================================
     * VALIDATE SEND MESSAGE
     * ============================================================
     */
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

    /*
     * ============================================================
     * SEND IMAGE MESSAGE
     * ============================================================
     */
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

        List<String> uploadedImageUrls = new ArrayList<>();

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

                Files.copy(
                        file.getInputStream(),
                        filePath,
                        StandardCopyOption.REPLACE_EXISTING);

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

            messageAttachmentRepository.save(
                    attachment);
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

        MessageResponse response = toResponse(
                savedMessage,
                sender);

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

        messagingTemplate.convertAndSend(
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

            messagingTemplate.convertAndSend(
                    topicPrefix
                            + "/users/"
                            + member.getUserId()
                            + "/rooms",
                    roomUpdateEvent);
        }

        return response;
    }

    /*
     * ============================================================
     * REVOKE MESSAGE
     * ============================================================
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

        messagingTemplate.convertAndSend(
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

            messagingTemplate.convertAndSend(
                    topicPrefix
                            + "/users/"
                            + member.getUserId()
                            + "/rooms",
                    roomUpdateEvent);
        }

        return response;
    }

    /*
     * ============================================================
     * DELETE MESSAGE
     * ============================================================
     */
    @Transactional
    public void deleteMessage(
            Long messageId,
            Long userId) {

        revokeMessage(
                messageId,
                userId);
    }

    /*
     * ============================================================
     * RESOLVE REPLY MESSAGE
     * ============================================================
     */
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

    /*
     * ============================================================
     * RESPONSE FOR SEARCH
     * ============================================================
     */
    public MessageResponse toResponseForSearch(
            Message message,
            ChatRoomMember sender) {

        return toResponse(
                message,
                sender);
    }

    /*
     * ============================================================
     * PAGINATED MESSAGES
     * ============================================================
     */
    public MessagePageResponse getRoomMessagesPage(
            Long roomId,
            Long userId,
            Long beforeMessageId,
            Integer size) {

        chatRoomMemberRepository
                .findByRoomIdAndUserIdAndIsActiveTrue(
                        roomId,
                        userId)
                .orElseThrow(
                        () -> new RuntimeException(
                                "Bạn không có quyền xem phòng chat này"));

        int limit = size == null
                || size <= 0
                        ? 30
                        : Math.min(
                                size,
                                50);

        Pageable pageable = PageRequest.of(
                0,
                limit + 1);

        List<Message> rawMessages;

        if (beforeMessageId == null) {

            rawMessages = messageRepository
                    .findByRoomIdAndIsDeletedFalseOrderByMessageIdDesc(
                            roomId,
                            pageable);

        } else {

            rawMessages = messageRepository
                    .findByRoomIdAndIsDeletedFalseAndMessageIdLessThanOrderByMessageIdDesc(
                            roomId,
                            beforeMessageId,
                            pageable);
        }

        boolean hasMore = rawMessages.size() > limit;

        List<Message> pageMessages = rawMessages
                .stream()
                .limit(
                        limit)
                .sorted(
                        (a, b) -> a.getMessageId()
                                .compareTo(
                                        b.getMessageId()))
                .toList();

        List<MessageResponse> responses = pageMessages
                .stream()
                .map(
                        message -> {

                            ChatRoomMember sender = chatRoomMemberRepository
                                    .findByRoomIdAndUserIdAndIsActiveTrue(
                                            roomId,
                                            message.getSenderId())
                                    .orElse(null);

                            return toResponseForSearch(
                                    message,
                                    sender);
                        })
                .toList();

        Long nextBeforeMessageId = pageMessages.isEmpty()
                ? null
                : pageMessages
                        .get(0)
                        .getMessageId();

        return MessagePageResponse.builder()
                .messages(
                        responses)
                .hasMore(
                        hasMore)
                .nextBeforeMessageId(
                        nextBeforeMessageId)
                .build();
    }

    /*
     * ============================================================
     * RESOLVE MODERATION STATUS
     * ============================================================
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
