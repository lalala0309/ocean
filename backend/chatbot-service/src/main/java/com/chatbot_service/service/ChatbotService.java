package com.chatbot_service.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.chatbot_service.dto.AiAnalyzeRequestDTO;
import com.chatbot_service.dto.AiAnalyzeResponseDTO;
import com.chatbot_service.dto.ChatHistoryItemDTO;
import com.chatbot_service.dto.ChatRequestDTO;
import com.chatbot_service.dto.ChatResponseDTO;
import com.common_security.jwt.JwtUser;

import lombok.RequiredArgsConstructor;

import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ChatbotService {

    private final AiClientService aiClientService;
    private final OceanToolRouterService toolRouterService;
    private final OceanReplyBuilderService replyBuilderService;
    private final ChatHistoryService chatHistoryService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public ChatResponseDTO handleMessage(
            ChatRequestDTO request,
            Authentication authentication
    ) {
        String sessionId = request.getSessionId();

        if (sessionId == null || sessionId.isBlank()) {
            sessionId = UUID.randomUUID().toString();
        }

        boolean isAuthenticated = authentication != null
                && authentication.isAuthenticated()
                && !"anonymousUser".equals(authentication.getPrincipal());

        Long userId = extractUserId(authentication, isAuthenticated);

        chatHistoryService.getOrCreateSession(
                sessionId,
                userId,
                isAuthenticated
        );

        String currentIntent = null;

        var currentSession = chatHistoryService.getSession(sessionId);

        if (currentSession != null) {
        currentIntent = currentSession.getCurrentIntent();
        }

        chatHistoryService.saveUserMessage(
                sessionId,
                request.getMessage()
        );

        List<ChatHistoryItemDTO> history = chatHistoryService
                .getRecentHistory(sessionId, 8);

        AiAnalyzeResponseDTO aiResult = aiClientService.analyzeMessage(
                AiAnalyzeRequestDTO.builder()
                        .message(request.getMessage())
                        .history(history)
                        .currentIntent(currentIntent)
                        .build()
        );
        System.out.println("=================================");
        System.out.println("MESSAGE = " + request.getMessage());
        System.out.println("LAT = " + request.getLatitude());
        System.out.println("LNG = " + request.getLongitude());
        System.out.println("INTENT = " + aiResult.getIntent());
        System.out.println("ARGS BEFORE = " + aiResult.getArgs());
        
        if (request.getLatitude() != null && request.getLongitude() != null) {
                aiResult.getArgs().put("latitude", request.getLatitude());
                aiResult.getArgs().put("longitude", request.getLongitude());
                System.out.println("ARGS AFTER = " + aiResult.getArgs());
        }

        chatHistoryService.updateCurrentIntent(
                sessionId,
                aiResult.getIntent()
        );

        if (Boolean.TRUE.equals(aiResult.getNeedClarification())) {
            String reply = aiResult.getClarificationQuestion();

            chatHistoryService.saveAssistantMessage(
                    sessionId,
                    reply,
                    aiResult.getIntent(),
                    null
            );

            return ChatResponseDTO.builder()
                    .sessionId(sessionId)
                    .intent(aiResult.getIntent())
                    .reply(reply)
                    .data(null)
                    .build();
        }

        Object toolResult = toolRouterService.execute(
                aiResult.getIntent(),
                aiResult.getArgs(),
                request.getMessage(),
                userId,
                isAuthenticated
        );

        String finalReply = replyBuilderService.buildReply(
                aiResult.getIntent(),
                toolResult
        );

        String rawData = toJson(toolResult);

        chatHistoryService.saveAssistantMessage(
                sessionId,
                finalReply,
                aiResult.getIntent(),
                rawData
        );

        return ChatResponseDTO.builder()
                .sessionId(sessionId)
                .intent(aiResult.getIntent())
                .reply(finalReply)
                .data(toolResult)
                .build();
    }

    private Long extractUserId(Authentication authentication, boolean isAuthenticated) {
        if (!isAuthenticated || authentication == null) {
            return null;
        }

        Object principal = authentication.getPrincipal();

        if (principal instanceof JwtUser jwtUser) {
            return jwtUser.authId();
        }

        try {
            return Long.parseLong(authentication.getName());
        } catch (Exception e) {
            return null;
        }
    }

    private String toJson(Object data) {
        try {
            return objectMapper.writeValueAsString(data);
        } catch (Exception e) {
            return null;
        }
    }
}