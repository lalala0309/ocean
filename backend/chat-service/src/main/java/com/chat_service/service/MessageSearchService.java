package com.chat_service.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.chat_service.dto.message.MessageResponse;
import com.chat_service.entity.ChatRoomMember;
import com.chat_service.entity.Message;
import com.chat_service.enums.MessageType;
import com.chat_service.enums.ModerationStatus;
import com.chat_service.repository.ChatRoomMemberRepository;
import com.chat_service.repository.MessageRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MessageSearchService {

    private final MessageRepository messageRepository;
    private final ChatRoomMemberRepository chatRoomMemberRepository;
    private final MessageService messageService;

    public List<MessageResponse> searchMessages(
            Long roomId,
            Long userId,
            String keyword) {

        chatRoomMemberRepository
                .findByRoomIdAndUserIdAndIsActiveTrue(roomId, userId)
                .orElseThrow(() -> new RuntimeException("Bạn không có quyền tìm kiếm trong phòng chat này"));

        if (keyword == null || keyword.trim().isEmpty()) {
            return List.of();
        }

        List<Message> messages = messageRepository
                .findTop30ByRoomIdAndMessageTypeAndIsDeletedFalseAndModerationStatusInAndContentContainingIgnoreCaseOrderByCreatedAtDesc(
                        roomId,
                        MessageType.TEXT,
                        List.of(ModerationStatus.APPROVED, ModerationStatus.FLAGGED),
                        keyword.trim());

        return messages.stream()
                .map(message -> {
                    ChatRoomMember sender = chatRoomMemberRepository
                            .findByRoomIdAndUserIdAndIsActiveTrue(roomId, message.getSenderId())
                            .orElse(null);

                    return messageService.toResponseForSearch(message, sender);
                })
                .toList();
    }
}
