package com.chat_service.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import com.chat_service.dto.message.MessageResponse;
import com.chat_service.dto.message.ReadRoomRequest;
import com.chat_service.dto.message.SendMessageRequest;
import com.chat_service.dto.websocket.ChatMessageEvent;
import com.chat_service.dto.websocket.ChatModerationErrorEvent;
import com.chat_service.dto.websocket.ChatRoomUpdateEvent;
import com.chat_service.dto.websocket.ChatSendMessageRequest;
import com.chat_service.dto.websocket.ChatTypingEvent;
import com.chat_service.entity.ChatRoomMember;
import com.chat_service.enums.ChatEventType;
import com.chat_service.repository.ChatRoomMemberRepository;
import com.chat_service.service.MessageService;

import lombok.RequiredArgsConstructor;

@Controller
@RequiredArgsConstructor
public class ChatWebSocketController {
    /** Service lưu tin nhắn và xử lý quyền/kiểm duyệt hiện có. */
    private final MessageService messageService;
    /** Broker STOMP dùng chung để gửi sự kiện realtime. */
    private final SimpMessagingTemplate messagingTemplate;
    /** Repository lấy thành viên nhận cập nhật phòng. */
    private final ChatRoomMemberRepository chatRoomMemberRepository;
    /** Prefix topic lấy từ môi trường, mặc định hiện tại là /topic/chat. */
    @Value("${websocket.topic-prefix}")
    private String topicPrefix;

    /** Gửi tin nhắn, sau khi Service trả kết quả thì phát sự kiện như luồng cũ. */
    @MessageMapping("/chat.send")
    public void sendMessage(ChatSendMessageRequest request) {
        try {
            SendMessageRequest sendRequest = new SendMessageRequest();
            sendRequest.setRoomId(request.getRoomId());
            sendRequest.setSenderId(request.getSenderId());
            sendRequest.setMessageType(request.getMessageType());
            sendRequest.setContent(request.getContent());
            sendRequest.setReplyToMessageId(request.getReplyToMessageId());
            MessageResponse response = messageService.sendMessage(sendRequest);
            ChatMessageEvent event = ChatMessageEvent.builder()
                    .eventType(ChatEventType.NEW_MESSAGE).message(response).build();
            messagingTemplate.convertAndSend(topicPrefix + "/rooms/" + request.getRoomId(), event);
            ChatRoomUpdateEvent roomUpdateEvent = ChatRoomUpdateEvent.builder()
                    .roomId(request.getRoomId()).senderId(response.getSenderId())
                    .lastMessage("IMAGE".equals(response.getMessageType()) ? "[Hình ảnh]" : response.getContent())
                    .lastMessageAt(response.getCreatedAt()).messageType(response.getMessageType()).build();
            // Một truy vấn lấy thành viên, tái sử dụng cùng DTO cho mọi người nhận.
            // Giữ điều kiện cũ: chỉ bỏ qua FALSE, không tự đổi cách xử lý NULL.
            List<ChatRoomMember> members = chatRoomMemberRepository.findByRoomId(request.getRoomId());
            for (ChatRoomMember member : members) {
                if (Boolean.FALSE.equals(member.getIsActive()))
                    continue;
                messagingTemplate.convertAndSend(topicPrefix + "/users/" + member.getUserId() + "/rooms",
                        roomUpdateEvent);
            }
        } catch (RuntimeException e) {
            // Giữ hợp đồng moderation-errors hiện tại; không thay đổi phân loại lỗi.
            String msg = e.getMessage();
            String decision = msg != null && msg.contains("vi phạm") ? "BLOCKED" : "REVIEW_REQUIRED";
            messagingTemplate.convertAndSend(topicPrefix + "/users/" + request.getSenderId() + "/moderation-errors",
                    ChatModerationErrorEvent.builder().roomId(request.getRoomId()).senderId(request.getSenderId())
                            .decision(decision).message(msg != null ? msg : "Tin nhắn không đạt yêu cầu kiểm duyệt")
                            .build());
        }
    }

    /** Chuyển tiếp typing event theo đúng topic hiện có. */
    @MessageMapping("/chat.typing")
    public void typing(ChatTypingEvent event) {
        messagingTemplate.convertAndSend(topicPrefix + "/rooms/" + event.getRoomId() + "/typing", event);
    }

    /** Đánh dấu đã đọc, sử dụng cùng Service với REST API. */
    @MessageMapping("/chat.read")
    public void readRoom(ReadRoomRequest request) {
        messageService.markRoomAsRead(request.getRoomId(), request.getUserId());
    }
}
