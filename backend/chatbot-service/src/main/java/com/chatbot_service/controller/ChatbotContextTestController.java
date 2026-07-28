package com.chatbot_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.chatbot_service.dto.ConsultingContextDTO;
import com.chatbot_service.dto.ContextMergeRequestDTO;
import com.chatbot_service.entity.ChatSession;
import com.chatbot_service.service.ChatSessionService;
import com.chatbot_service.service.ConsultingContextService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/chatbot/test/context")
@RequiredArgsConstructor
public class ChatbotContextTestController {

    private final ChatSessionService chatSessionService;
    private final ConsultingContextService consultingContextService;

    @PostMapping("/merge")
    public ResponseEntity<ConsultingContextDTO> merge(
            @RequestBody ContextMergeRequestDTO request
    ) {
        validateSessionId(
                request.getSessionId()
        );

        /*
         * Controller test hiện dùng sessionId cũ như guestId.
         * ChatSessionService sẽ tạo hoặc lấy ACTIVE session
         * tương ứng cho khách chưa đăng nhập.
         */
        ChatSession activeSession =
                chatSessionService.getOrCreateActiveSession(
                        null,
                        request.getSessionId()
                );

        ConsultingContextDTO result =
                consultingContextService.mergeContext(
                        activeSession.getSessionId(),
                        request.getUpdates(),
                        request.getFieldsToClear()
                );

        return ResponseEntity.ok(result);
    }

    @GetMapping
    public ResponseEntity<ConsultingContextDTO> get(
            @RequestParam String sessionId
    ) {
        validateSessionId(sessionId);

        ChatSession activeSession =
                chatSessionService.getOrCreateActiveSession(
                        null,
                        sessionId
                );

        return ResponseEntity.ok(
                consultingContextService.getContext(
                        activeSession.getSessionId()
                )
        );
    }

    @PostMapping("/reset")
    public ResponseEntity<ConsultingContextDTO> reset(
            @RequestParam String sessionId
    ) {
        validateSessionId(sessionId);

        ChatSession activeSession =
                chatSessionService.getOrCreateActiveSession(
                        null,
                        sessionId
                );

        return ResponseEntity.ok(
                consultingContextService.resetContext(
                        activeSession.getSessionId()
                )
        );
    }

    private void validateSessionId(
            String sessionId
    ) {
        if (sessionId == null
                || sessionId.isBlank()) {
            throw new IllegalArgumentException(
                    "sessionId không được để trống"
            );
        }
    }
}