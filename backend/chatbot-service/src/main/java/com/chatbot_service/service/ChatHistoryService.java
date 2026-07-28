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
import com.chatbot_service.enums.ChatSenderType;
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

    private static final String CONSULTING_KEY =
            "consulting";

    private static final String BOOKING_KEY =
            "booking";

    private final ChatSessionRepository chatSessionRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ObjectMapper objectMapper;

    @Transactional
    public void updateCurrentIntent(
            String sessionId,
            String intent
    ) {
        chatSessionRepository
                .findBySessionId(sessionId)
                .ifPresent(session -> {
                    session.setCurrentIntent(intent);
                    session.setUpdatedAt(
                            LocalDateTime.now()
                    );

                    chatSessionRepository.save(session);
                });
    }

    public Map<String, Object> getDraftData(
            String sessionId
    ) {
        ChatSession session =
                getSession(sessionId);

        if (session == null
                || session.getDraftData() == null
                || session.getDraftData().isBlank()) {
            return new LinkedHashMap<>();
        }

        try {
            return objectMapper.readValue(
                    session.getDraftData(),
                    new TypeReference<
                            LinkedHashMap<String, Object>
                    >() {
                    }
            );
        } catch (Exception exception) {
            log.error(
                    "Không đọc được draft_data của session {}",
                    sessionId,
                    exception
            );

            return new LinkedHashMap<>();
        }
    }

    public Map<String, Object> getConsultingData(
            String sessionId
    ) {
        return getNamespaceData(
                sessionId,
                CONSULTING_KEY
        );
    }

    public Map<String, Object> getBookingData(
            String sessionId
    ) {
        return getNamespaceData(
                sessionId,
                BOOKING_KEY
        );
    }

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

    public Map<String, Object> mergeDraftData(
            String sessionId,
            Map<String, Object> newData
    ) {
        return mergeBookingData(
                sessionId,
                newData
        );
    }

    public void clearConsultingData(
            String sessionId
    ) {
        clearNamespace(
                sessionId,
                CONSULTING_KEY
        );
    }

    public void clearBookingData(
            String sessionId
    ) {
        clearNamespace(
                sessionId,
                BOOKING_KEY
        );
    }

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
        ChatSession session =
                chatSessionRepository
                        .findBySessionId(sessionId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Không tìm thấy phiên chat"
                                )
                        );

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
        } catch (Exception exception) {
            log.error(
                    "Không lưu được draft_data cho session {}",
                    sessionId,
                    exception
            );

            throw new IllegalStateException(
                    "Không lưu được context chatbot",
                    exception
            );
        }

        session.setUpdatedAt(
                LocalDateTime.now()
        );

        chatSessionRepository.save(session);
    }

    @Transactional
    public void saveUserMessage(
            String sessionId,
            String content
    ) {
        saveMessage(
                sessionId,
                ChatSenderType.USER,
                content,
                null,
                null
        );
    }

    @Transactional
    public void saveAssistantMessage(
            String sessionId,
            String content,
            String intent,
            String rawData
    ) {
        saveMessage(
                sessionId,
                ChatSenderType.ASSISTANT,
                content,
                intent,
                rawData
        );
    }

    public List<ChatHistoryItemDTO> getRecentHistory(
            String sessionId,
            int limit
    ) {
        int safeLimit =
                Math.max(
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
                                .role(
                                        message
                                                .getSender()
                                                .name()
                                )
                                .content(
                                        message.getContent()
                                )
                                .build()
                )
                .toList();
    }

    private void saveMessage(
            String sessionId,
            ChatSenderType sender,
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
                        .createdAt(
                                LocalDateTime.now()
                        )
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
    @Transactional
        public Map<String, Object> replaceConsultingData(
                        String sessionId,
                        Map<String, Object> newConsultingData
                ) {
                Map<String, Object> completeDraft =
                        getDraftData(sessionId);

                Map<String, Object> safeConsultingData =
                        newConsultingData == null
                                ? new LinkedHashMap<>()
                                : new LinkedHashMap<>(
                                        newConsultingData
                                );

                if (safeConsultingData.isEmpty()) {
                        completeDraft.remove(
                                CONSULTING_KEY
                        );
                } else {
                        completeDraft.put(
                                CONSULTING_KEY,
                                safeConsultingData
                        );
                }

                saveDraftData(
                        sessionId,
                        completeDraft
                );

                return safeConsultingData;
                }
}