package com.chat_service.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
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
import com.chat_service.dto.client.booking.BookingChatPermissionResponse;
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

    private final SimpMessagingTemplate messagingTemplate;

    @Value("${chat.upload-dir:uploads/chat/images}")
    private String uploadDir;

    @Transactional
    public MessageResponse sendMessage(SendMessageRequest request) {

        ChatRoom room = chatRoomRepository.findById(request.getRoomId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy phòng chat"));

        ChatRoomMember sender = validateCanSendMessage(room, request.getSenderId());
        Message replyToMessage = resolveReplyMessage(room.getRoomId(), request.getReplyToMessageId());
        Message message = Message.builder()
                .roomId(room.getRoomId())
                .senderId(request.getSenderId())
                .senderRole(sender.getMemberRole())
                .messageType(request.getMessageType())
                .content(request.getContent())
                .moderationStatus(ModerationStatus.APPROVED)
                .replyToMessage(replyToMessage)
                .isDeleted(false)
                .build();

        Message savedMessage = messageRepository.save(message);

        room.setLastMessageAt(savedMessage.getCreatedAt());
        chatRoomRepository.save(room);

        return toResponse(savedMessage, sender);
    }

    public List<MessageResponse> getRoomMessages(Long roomId, Long userId) {

        chatRoomMemberRepository
                .findByRoomIdAndUserIdAndIsActiveTrue(roomId, userId)
                .orElseThrow(() -> new RuntimeException("Bạn không có quyền xem phòng chat này"));

        return messageRepository.findByRoomIdOrderByCreatedAtAsc(roomId)
                .stream()
                .map(message -> {
                    ChatRoomMember sender = chatRoomMemberRepository
                            .findByRoomIdAndUserIdAndIsActiveTrue(roomId, message.getSenderId())
                            .orElse(null);

                    return toResponse(message, sender);
                })
                .toList();
    }

    private MessageResponse toResponse(Message message, ChatRoomMember sender) {

        List<MessageAttachmentResponse> attachments = messageAttachmentRepository
                .findByMessageId(message.getMessageId())
                .stream()
                .map(attachment -> MessageAttachmentResponse.builder()
                        .attachmentId(attachment.getAttachmentId())
                        .fileUrl(attachment.getFileUrl())
                        .fileType(attachment.getFileType())
                        .fileName(attachment.getFileName())
                        .fileSize(attachment.getFileSize())
                        .build())
                .toList();

        Message reply = message.getReplyToMessage();

        ChatRoomMember replySender = null;

        if (reply != null) {
            replySender = chatRoomMemberRepository
                    .findByRoomIdAndUserIdAndIsActiveTrue(reply.getRoomId(), reply.getSenderId())
                    .orElse(null);
        }

        return MessageResponse.builder()
                .messageId(message.getMessageId())
                .roomId(message.getRoomId())
                .senderId(message.getSenderId())
                .senderRole(message.getSenderRole().name())
                .senderName(sender != null ? sender.getDisplayName() : "Người dùng")
                .senderAvatar(sender != null ? sender.getAvatarUrl() : null)
                .messageType(message.getMessageType().name())
                .content(message.getContent())
                .moderationStatus(message.getModerationStatus().name())
                .isDeleted(message.getIsDeleted())
                .createdAt(message.getCreatedAt())
                .replyToMessageId(reply != null ? reply.getMessageId() : null)
                .replyToSenderId(reply != null ? reply.getSenderId() : null)
                .replyToSenderName(replySender != null ? replySender.getDisplayName() : null)
                .replyToContent(reply != null ? reply.getContent() : null)
                .replyToType(reply != null && reply.getMessageType() != null ? reply.getMessageType().name() : null)
                .replyToRevoked(reply != null ? reply.getIsDeleted() : null)
                .attachments(attachments)
                .build();
    }

    @Transactional
    public void markRoomAsRead(Long roomId, Long userId) {

        chatRoomMemberRepository
                .findByRoomIdAndUserIdAndIsActiveTrue(roomId, userId)
                .orElseThrow(() -> new RuntimeException("Bạn không có quyền đọc phòng chat này"));

        List<Message> messages = messageRepository
                .findByRoomIdAndIsDeletedFalseOrderByCreatedAtAsc(roomId);

        for (Message message : messages) {

            if (message.getSenderId().equals(userId)) {
                continue;
            }

            boolean alreadyRead = messageReadRepository
                    .existsByIdMessageIdAndIdUserId(message.getMessageId(), userId);

            if (alreadyRead) {
                continue;
            }

            MessageRead read = MessageRead.builder()
                    .id(new MessageReadId(message.getMessageId(), userId))
                    .build();

            messageReadRepository.save(read);
        }

        ChatReadEvent event = ChatReadEvent.builder()
                .roomId(roomId)
                .userId(userId)
                .readAt(LocalDateTime.now())
                .build();

        messagingTemplate.convertAndSend(
                "/topic/chat/rooms/" + roomId + "/read",
                event);
    }

    private ChatRoomMember validateCanSendMessage(ChatRoom room, Long senderId) {

        if (room.getStatus() == null || !"ACTIVE".equals(room.getStatus().name())) {
            throw new RuntimeException("Phòng chat không còn hoạt động");
        }

        ChatRoomMember sender = chatRoomMemberRepository
                .findByRoomIdAndUserIdAndIsActiveTrue(room.getRoomId(), senderId)
                .orElseThrow(() -> new RuntimeException("Bạn không phải thành viên phòng chat này"));

        if (room.getRoomType() == RoomType.BOOKING_STAFF_CUSTOMER) {

            BookingChatPermissionResponse permission = bookingClient.checkChatPermission(
                    room.getBookingId(),
                    room.getCustomerId(),
                    room.getStaffUserId());

            if (permission.getAllowed() == null || !permission.getAllowed()) {
                throw new RuntimeException(permission.getReason());
            }
        }

        return sender;
    }

    @Transactional
    public MessageResponse sendImageMessage(
            Long roomId,
            Long senderId,
            Long replyToMessageId,
            List<MultipartFile> files) {

        ChatRoom room = chatRoomRepository.findById(roomId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy phòng chat"));

        ChatRoomMember sender = validateCanSendMessage(room, senderId);

        if (files == null || files.isEmpty()) {
            throw new RuntimeException("Vui lòng chọn ít nhất một ảnh");
        }
        Message replyToMessage = resolveReplyMessage(room.getRoomId(), replyToMessageId);
        Message message = Message.builder()
                .roomId(room.getRoomId())
                .senderId(senderId)
                .senderRole(sender.getMemberRole())
                .messageType(MessageType.IMAGE)
                .content(null)
                .replyToMessage(replyToMessage)
                .moderationStatus(ModerationStatus.APPROVED)
                .isDeleted(false)
                .build();

        Message savedMessage = messageRepository.save(message);

        for (MultipartFile file : files) {
            if (file.isEmpty()) {
                continue;
            }

            String fileType = file.getContentType();

            if (fileType == null || !fileType.startsWith("image/")) {
                throw new RuntimeException("Chỉ cho phép upload ảnh");
            }

            String originalName = file.getOriginalFilename();
            String safeName = originalName == null ? "image" : originalName.replaceAll("[^a-zA-Z0-9._-]", "_");
            String storedName = UUID.randomUUID() + "_" + safeName;

            try {
                Path folderPath = Paths.get(uploadDir);
                Files.createDirectories(folderPath);

                Path filePath = folderPath.resolve(storedName);
                Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

                String fileUrl = "/" + uploadDir.replace("\\", "/") + "/" + storedName;

                MessageAttachment attachment = MessageAttachment.builder()
                        .messageId(savedMessage.getMessageId())
                        .fileUrl(fileUrl)
                        .fileType(fileType)
                        .fileName(originalName)
                        .fileSize(file.getSize())
                        .build();

                messageAttachmentRepository.save(attachment);

            } catch (IOException e) {
                throw new RuntimeException("Upload ảnh thất bại");
            }
        }

        room.setLastMessageAt(LocalDateTime.now());
        chatRoomRepository.save(room);

        MessageResponse response = toResponse(savedMessage, sender);

        ChatMessageEvent event = ChatMessageEvent.builder()
                .eventType(ChatEventType.NEW_MESSAGE)
                .message(response)
                .build();

        messagingTemplate.convertAndSend(
                "/topic/chat/rooms/" + roomId,
                event);

        ChatRoomUpdateEvent roomUpdateEvent = ChatRoomUpdateEvent.builder()
                .roomId(roomId)
                .senderId(response.getSenderId())
                .lastMessage("[Hình ảnh]")
                .lastMessageAt(response.getCreatedAt())
                .messageType(response.getMessageType())
                .build();

        List<ChatRoomMember> members = chatRoomMemberRepository.findByRoomId(roomId);

        for (ChatRoomMember member : members) {
            if (Boolean.FALSE.equals(member.getIsActive())) {
                continue;
            }

            messagingTemplate.convertAndSend(
                    "/topic/chat/users/" + member.getUserId() + "/rooms",
                    roomUpdateEvent);
        }

        return response;
    }

    @Transactional
    public MessageResponse revokeMessage(Long messageId, Long userId) {

        Message message = messageRepository.findById(messageId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy tin nhắn"));

        if (!message.getSenderId().equals(userId)) {
            throw new RuntimeException("Bạn chỉ có thể thu hồi tin nhắn của chính mình");
        }

        if (message.getCreatedAt().plusMinutes(5).isBefore(LocalDateTime.now())) {
            throw new RuntimeException("Tin nhắn chỉ có thể thu hồi trong vòng 5 phút");
        }

        ChatRoomMember sender = chatRoomMemberRepository
                .findByRoomIdAndUserIdAndIsActiveTrue(message.getRoomId(), userId)
                .orElse(null);

        message.setIsDeleted(true);
        message.setContent("Tin nhắn đã được thu hồi");

        Message savedMessage = messageRepository.save(message);

        MessageResponse response = toResponse(savedMessage, sender);

        ChatMessageEvent event = ChatMessageEvent.builder()
                .eventType(ChatEventType.REVOKED_MESSAGE)
                .message(response)
                .build();

        messagingTemplate.convertAndSend(
                "/topic/chat/rooms/" + message.getRoomId(),
                event);

        // cập nhật hàng đợi bên trái cho tất cả thành viên
        ChatRoomUpdateEvent roomUpdateEvent = ChatRoomUpdateEvent.builder()
                .roomId(message.getRoomId())
                .senderId(response.getSenderId())
                .lastMessage("Tin nhắn đã được thu hồi")
                .lastMessageAt(response.getCreatedAt())
                .messageType(response.getMessageType())
                .build();

        List<ChatRoomMember> members = chatRoomMemberRepository.findByRoomId(message.getRoomId());

        for (ChatRoomMember member : members) {
            if (Boolean.FALSE.equals(member.getIsActive())) {
                continue;
            }

            messagingTemplate.convertAndSend(
                    "/topic/chat/users/" + member.getUserId() + "/rooms",
                    roomUpdateEvent);
        }

        return response;
    }

    @Transactional
    public void deleteMessage(Long messageId, Long userId) {
        revokeMessage(messageId, userId);
    }

    private Message resolveReplyMessage(Long roomId, Long replyToMessageId) {
        if (replyToMessageId == null) {
            return null;
        }

        Message replyMessage = messageRepository.findById(replyToMessageId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy tin nhắn được trả lời"));

        if (!replyMessage.getRoomId().equals(roomId)) {
            throw new RuntimeException("Không thể trả lời tin nhắn thuộc phòng khác");
        }

        return replyMessage;
    }

    public MessageResponse toResponseForSearch(Message message, ChatRoomMember sender) {
        return toResponse(message, sender);
    }

    public MessagePageResponse getRoomMessagesPage(
            Long roomId,
            Long userId,
            Long beforeMessageId,
            Integer size) {

        chatRoomMemberRepository
                .findByRoomIdAndUserIdAndIsActiveTrue(roomId, userId)
                .orElseThrow(() -> new RuntimeException("Bạn không có quyền xem phòng chat này"));

        int limit = size == null || size <= 0 ? 30 : Math.min(size, 50);

        Pageable pageable = PageRequest.of(0, limit + 1);

        List<Message> rawMessages;

        if (beforeMessageId == null) {
            rawMessages = messageRepository
                    .findByRoomIdAndIsDeletedFalseOrderByMessageIdDesc(roomId, pageable);
        } else {
            rawMessages = messageRepository
                    .findByRoomIdAndIsDeletedFalseAndMessageIdLessThanOrderByMessageIdDesc(
                            roomId,
                            beforeMessageId,
                            pageable);
        }

        boolean hasMore = rawMessages.size() > limit;

        List<Message> pageMessages = rawMessages.stream()
                .limit(limit)
                .sorted((a, b) -> a.getMessageId().compareTo(b.getMessageId()))
                .toList();

        List<MessageResponse> responses = pageMessages.stream()
                .map(message -> {
                    ChatRoomMember sender = chatRoomMemberRepository
                            .findByRoomIdAndUserIdAndIsActiveTrue(roomId, message.getSenderId())
                            .orElse(null);

                    return toResponseForSearch(message, sender);
                })
                .toList();

        Long nextBeforeMessageId = pageMessages.isEmpty()
                ? null
                : pageMessages.get(0).getMessageId();

        return MessagePageResponse.builder()
                .messages(responses)
                .hasMore(hasMore)
                .nextBeforeMessageId(nextBeforeMessageId)
                .build();
    }
}
