package com.chat_service.controller;

import java.util.List;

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

    private final MessageService messageService;
    private final SimpMessagingTemplate messagingTemplate;
    private final ChatRoomMemberRepository chatRoomMemberRepository;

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
                    .eventType(ChatEventType.NEW_MESSAGE)
                    .message(response)
                    .build();

            messagingTemplate.convertAndSend(
                    "/topic/chat/rooms/" + request.getRoomId(),
                    event);

            ChatRoomUpdateEvent roomUpdateEvent = ChatRoomUpdateEvent.builder()
                    .roomId(request.getRoomId())
                    .senderId(response.getSenderId())
                    .lastMessage(
                            "IMAGE".equals(response.getMessageType())
                                    ? "[Hình ảnh]"
                                    : response.getContent())
                    .lastMessageAt(response.getCreatedAt())
                    .messageType(response.getMessageType())
                    .build();

            List<ChatRoomMember> members = chatRoomMemberRepository.findByRoomId(request.getRoomId());

            for (ChatRoomMember member : members) {
                if (Boolean.FALSE.equals(member.getIsActive())) {
                    continue;
                }

                messagingTemplate.convertAndSend(
                        "/topic/chat/users/" + member.getUserId() + "/rooms",
                        roomUpdateEvent);
            }

        } catch (RuntimeException e) {
            String msg = e.getMessage();

            String decision = "REVIEW_REQUIRED";

            if (msg != null && msg.contains("vi phạm")) {
                decision = "BLOCKED";
            }

            messagingTemplate.convertAndSend(
                    "/topic/chat/users/" + request.getSenderId() + "/moderation-errors",
                    ChatModerationErrorEvent.builder()
                            .roomId(request.getRoomId())
                            .senderId(request.getSenderId())
                            .decision(decision)
                            .message(msg != null ? msg : "Tin nhắn không đạt yêu cầu kiểm duyệt")
                            .build());
        }
    }

    @MessageMapping("/chat.typing")
    public void typing(ChatTypingEvent event) {

        messagingTemplate.convertAndSend(
                "/topic/chat/rooms/" + event.getRoomId() + "/typing",
                event);
    }

    @MessageMapping("/chat.read")
    public void readRoom(ReadRoomRequest request) {
        messageService.markRoomAsRead(
                request.getRoomId(),
                request.getUserId());
    }
}
