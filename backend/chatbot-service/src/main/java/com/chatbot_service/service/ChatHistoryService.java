package com.chatbot_service.service;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.chatbot_service.dto.ChatHistoryItemDTO;
import com.chatbot_service.entity.ChatMessage;
import com.chatbot_service.entity.ChatSession;
import com.chatbot_service.repository.ChatMessageRepository;
import com.chatbot_service.repository.ChatSessionRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatHistoryService {

    private static final String CONSULTING_KEY = "consulting";
    private static final String BOOKING_KEY = "booking";

    private final ChatSessionRepository chatSessionRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ObjectMapper objectMapper;

    @Transactional
    public ChatSession getOrCreateSession(
            String sessionId,
            Long userId,
            boolean isAuthenticated
    ) {
        return chatSessionRepository.findBySessionId(sessionId)
                .map(session -> {
                    /*
                     * Không xóa userId cũ nếu request anonymous tạm thời.
                     * Chỉ cập nhật userId khi thực sự có tài khoản đăng nhập.
                     */
                    if (userId != null) {
                        session.setUserId(userId);
                    }

                    session.setAuthenticated(isAuthenticated);
                    session.setUpdatedAt(LocalDateTime.now());

                    return chatSessionRepository.save(session);
                })
                .orElseGet(() ->
                        chatSessionRepository.save(
                                ChatSession.builder()
                                        .sessionId(sessionId)
                                        .userId(userId)
                                        .authenticated(isAuthenticated)
                                        .status("ACTIVE")
                                        .draftData("{}")
                                        .createdAt(LocalDateTime.now())
                                        .updatedAt(LocalDateTime.now())
                                        .build()
                        )
                );
    }

    @Transactional
    public void updateCurrentIntent(
            String sessionId,
            String intent
    ) {
        chatSessionRepository
                .findBySessionId(sessionId)
                .ifPresent(session -> {
                    session.setCurrentIntent(intent);
                    session.setUpdatedAt(LocalDateTime.now());

                    chatSessionRepository.save(session);
                });
    }

    /**
     * Đọc toàn bộ draft_data.
     *
     * Cấu trúc:
     * {
     *   "consulting": {},
     *   "booking": {}
     * }
     */
    public Map<String, Object> getDraftData(
            String sessionId
    ) {
        ChatSession session = getSession(sessionId);

        if (session == null
                || session.getDraftData() == null
                || session.getDraftData().isBlank()) {
            return new LinkedHashMap<>();
        }

        try {
            return objectMapper.readValue(
                    session.getDraftData(),
                    new TypeReference<LinkedHashMap<String, Object>>() {
                    }
            );
        } catch (Exception e) {
            log.error(
                    "Không đọc được draft_data của session {}",
                    sessionId,
                    e
            );

            return new LinkedHashMap<>();
        }
    }

    /**
     * Lấy namespace consulting.
     */
    public Map<String, Object> getConsultingData(
            String sessionId
    ) {
        return getNamespaceData(
                sessionId,
                CONSULTING_KEY
        );
    }

    /**
     * Lấy namespace booking.
     */
    public Map<String, Object> getBookingData(
            String sessionId
    ) {
        return getNamespaceData(
                sessionId,
                BOOKING_KEY
        );
    }

    /**
     * Merge dữ liệu vào consulting.
     */
    public Map<String, Object> mergeConsultingData(
            String sessionId,
            Map<String, Object> updates
    ) {
        return mergeNamespaceData(
                sessionId,
                CONSULTING_KEY,
                updates
        );
    }

    /**
     * Merge dữ liệu vào booking.
     */
    public Map<String, Object> mergeBookingData(
            String sessionId,
            Map<String, Object> updates
    ) {
        return mergeNamespaceData(
                sessionId,
                BOOKING_KEY,
                updates
        );
    }

    /**
     * Giữ tương thích code booking cũ.
     *
     * Trong code mới nên dùng mergeBookingData().
     */
    public Map<String, Object> mergeDraftData(
            String sessionId,
            Map<String, Object> newData
    ) {
        return mergeBookingData(
                sessionId,
                newData
        );
    }

    /**
     * Xóa riêng consulting.
     */
    public void clearConsultingData(
            String sessionId
    ) {
        clearNamespace(
                sessionId,
                CONSULTING_KEY
        );
    }

    /**
     * Xóa riêng booking.
     */
    public void clearBookingData(
            String sessionId
    ) {
        clearNamespace(
                sessionId,
                BOOKING_KEY
        );
    }

    /**
     * Giữ tương thích code booking cũ.
     *
     * Trước đây clearDraftData xóa toàn bộ draft.
     * Bây giờ chỉ xóa booking để không mất context tư vấn.
     */
    public void clearDraftData(
            String sessionId
    ) {
        clearBookingData(sessionId);
    }

    @Transactional
    public void saveDraftData(
            String sessionId,
            Map<String, Object> data
    ) {
        chatSessionRepository
                .findBySessionId(sessionId)
                .ifPresent(session -> {
                    try {
                        Map<String, Object> safeData =
                                data == null
                                        ? new LinkedHashMap<>()
                                        : data;

                        session.setDraftData(
                                objectMapper.writeValueAsString(
                                        safeData
                                )
                        );
                    } catch (Exception e) {
                        log.error(
                                "Không lưu được draft_data cho session {}",
                                sessionId,
                                e
                        );

                        throw new IllegalStateException(
                                "Không lưu được context chatbot",
                                e
                        );
                    }

                    session.setUpdatedAt(LocalDateTime.now());

                    chatSessionRepository.save(session);
                });
    }

    public void saveUserMessage(
            String sessionId,
            String content
    ) {
        saveMessage(
                sessionId,
                "USER",
                content,
                null,
                null
        );
    }

    public void saveAssistantMessage(
            String sessionId,
            String content,
            String intent,
            String rawData
    ) {
        saveMessage(
                sessionId,
                "ASSISTANT",
                content,
                intent,
                rawData
        );
    }

    public List<ChatHistoryItemDTO> getRecentHistory(
            String sessionId,
            int limit
    ) {
        int safeLimit = Math.max(
                1,
                Math.min(limit, 20)
        );

        List<ChatMessage> recentDesc =
                chatMessageRepository
                        .findBySessionIdOrderByCreatedAtDesc(
                                sessionId,
                                PageRequest.of(
                                        0,
                                        safeLimit
                                )
                        );

        Collections.reverse(recentDesc);

        return recentDesc.stream()
                .map(message ->
                        ChatHistoryItemDTO.builder()
                                .role(message.getSender())
                                .content(message.getContent())
                                .build()
                )
                .toList();
    }

    private void saveMessage(
            String sessionId,
            String sender,
            String content,
            String intent,
            String rawData
    ) {
        if (content == null || content.isBlank()) {
            return;
        }

        ChatMessage message =
                ChatMessage.builder()
                        .sessionId(sessionId)
                        .sender(sender)
                        .content(content.trim())
                        .intent(intent)
                        .rawData(rawData)
                        .createdAt(LocalDateTime.now())
                        .build();

        chatMessageRepository.save(message);
    }

    public ChatSession getSession(
            String sessionId
    ) {
        return chatSessionRepository
                .findBySessionId(sessionId)
                .orElse(null);
    }

    private Map<String, Object> getNamespaceData(
            String sessionId,
            String namespace
    ) {
        Map<String, Object> completeDraft =
                getDraftData(sessionId);

        return readMap(
                completeDraft.get(namespace)
        );
    }

    private Map<String, Object> mergeNamespaceData(
            String sessionId,
            String namespace,
            Map<String, Object> updates
    ) {
        Map<String, Object> completeDraft =
                getDraftData(sessionId);

        Map<String, Object> currentNamespace =
                readMap(
                        completeDraft.get(namespace)
                );

        deepMerge(
                currentNamespace,
                updates
        );

        completeDraft.put(
                namespace,
                currentNamespace
        );

        saveDraftData(
                sessionId,
                completeDraft
        );

        return currentNamespace;
    }

    private void clearNamespace(
            String sessionId,
            String namespace
    ) {
        Map<String, Object> completeDraft =
                getDraftData(sessionId);

        completeDraft.remove(namespace);

        saveDraftData(
                sessionId,
                completeDraft
        );
    }

    private void deepMerge(
            Map<String, Object> target,
            Map<String, Object> updates
    ) {
        if (updates == null) {
            return;
        }

        updates.forEach((key, value) -> {
            if (key == null || value == null) {
                return;
            }

            if (value instanceof String text
                    && text.isBlank()) {
                return;
            }

            if (value instanceof Map<?, ?> rawNestedMap) {
                Map<String, Object> currentNested =
                        readMap(
                                target.get(key)
                        );

                Map<String, Object> incomingNested =
                        convertMap(rawNestedMap);

                deepMerge(
                        currentNested,
                        incomingNested
                );

                target.put(
                        key,
                        currentNested
                );

                return;
            }

            target.put(
                    key,
                    value
            );
        });
    }

    private Map<String, Object> readMap(
            Object value
    ) {
        if (!(value instanceof Map<?, ?> rawMap)) {
            return new LinkedHashMap<>();
        }

        return convertMap(rawMap);
    }

    private Map<String, Object> convertMap(
            Map<?, ?> rawMap
    ) {
        Map<String, Object> result =
                new LinkedHashMap<>();

        rawMap.forEach((key, value) -> {
            if (key != null) {
                result.put(
                        key.toString(),
                        value
                );
            }
        });

        return result;
    }
}