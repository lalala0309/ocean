package com.chat_service.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.chat_service.dto.message.MessageResponse;
import com.chat_service.entity.Message;
import com.chat_service.enums.MessageType;
import com.chat_service.enums.ModerationStatus;
import com.chat_service.repository.ChatRoomMemberRepository;
import com.chat_service.repository.MessageRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MessageSearchService {
    /** Truy vấn tin nhắn, lịch sử và thống kê chưa đọc. */
    private final MessageRepository messageRepository;
    /** Kiểm tra quyền thành viên và lấy thành viên theo lô. */
    private final ChatRoomMemberRepository chatRoomMemberRepository;
    /** Tái sử dụng bộ ánh xạ DTO theo lô. */
    private final MessageService messageService;

    /** Kiểm tra quyền, tìm tối đa 30 tin hợp lệ và ánh xạ theo lô. */
    @Transactional(readOnly = true)
    public List<MessageResponse> searchMessages(Long roomId, Long userId, String keyword) {
        if (!chatRoomMemberRepository.existsByRoomIdAndUserIdAndIsActiveTrue(roomId, userId)) {
            throw new RuntimeException("Bạn không có quyền tìm kiếm trong phòng chat này");
        }
        if (keyword == null || keyword.trim().isEmpty())
            return List.of();

        List<Message> messages = messageRepository
                .findTop30ByRoomIdAndMessageTypeAndIsDeletedFalseAndModerationStatusInAndContentContainingIgnoreCaseOrderByCreatedAtDesc(
                        roomId, MessageType.TEXT,
                        List.of(ModerationStatus.APPROVED, ModerationStatus.FLAGGED), keyword.trim());
        return messageService.toResponses(messages);
    }
}
