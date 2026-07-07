package com.chatbot_service.service;

import com.chatbot_service.dto.ChatHistoryItemDTO;
import com.chatbot_service.entity.ChatMessage;
import com.chatbot_service.entity.ChatSession;
import com.chatbot_service.repository.ChatMessageRepository;
import com.chatbot_service.repository.ChatSessionRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ChatHistoryService {

    private final ChatSessionRepository chatSessionRepository;
    private final ChatMessageRepository chatMessageRepository;

    public ChatSession getOrCreateSession(
            String sessionId,
            Long userId,
            boolean isAuthenticated
    ) {
        return chatSessionRepository.findBySessionId(sessionId)
                .map(session -> {
                    session.setUserId(userId);
                    session.setAuthenticated(isAuthenticated);
                    session.setUpdatedAt(LocalDateTime.now());
                    return chatSessionRepository.save(session);
                })
                .orElseGet(() -> chatSessionRepository.save(
                        ChatSession.builder()
                                .sessionId(sessionId)
                                .userId(userId)
                                .authenticated(isAuthenticated)
                                .status("ACTIVE")
                                .createdAt(LocalDateTime.now())
                                .updatedAt(LocalDateTime.now())
                                .build()
                ));
    }

    public void updateCurrentIntent(String sessionId, String intent) {
        chatSessionRepository.findBySessionId(sessionId).ifPresent(session -> {
            session.setCurrentIntent(intent);
            session.setUpdatedAt(LocalDateTime.now());
            chatSessionRepository.save(session);
        });
    }

    public void saveUserMessage(String sessionId, String content) {
        saveMessage(sessionId, "USER", content, null, null);
    }

    public void saveAssistantMessage(
            String sessionId,
            String content,
            String intent,
            String rawData
    ) {
        saveMessage(sessionId, "ASSISTANT", content, intent, rawData);
    }

    public List<ChatHistoryItemDTO> getRecentHistory(String sessionId, int limit) {
        List<ChatMessage> messages =
                chatMessageRepository.findBySessionIdOrderByCreatedAtAsc(sessionId);

        int fromIndex = Math.max(messages.size() - limit, 0);

        return messages.subList(fromIndex, messages.size())
                .stream()
                .map(message -> ChatHistoryItemDTO.builder()
                        .role(message.getSender())
                        .content(message.getContent())
                        .build())
                .toList();
    }

    private void saveMessage(
            String sessionId,
            String sender,
            String content,
            String intent,
            String rawData
    ) {
        ChatMessage message = ChatMessage.builder()
                .sessionId(sessionId)
                .sender(sender)
                .content(content)
                .intent(intent)
                .rawData(rawData)
                .createdAt(LocalDateTime.now())
                .build();

        chatMessageRepository.save(message);
    }

    public ChatSession getSession(String sessionId) {
        return chatSessionRepository.findBySessionId(sessionId)
                .orElse(null);
    }
}