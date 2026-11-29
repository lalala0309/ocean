package com.call_service.controller;

import java.security.Principal;
import java.util.Map;

import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;

import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.annotation.SendToUser;

import org.springframework.stereotype.Controller;
import org.springframework.validation.annotation.Validated;

import com.call_service.dto.CallActionRequestDTO;
import com.call_service.dto.CallSignalRequestDTO;
import com.call_service.service.CallSessionService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@Controller
@Validated
@RequiredArgsConstructor
public class CallWebSocketController {

    private final CallSessionService callSessionService;

    /*
     * Trả sessionId thực tế về đúng kết nối yêu cầu.
     */
    @MessageMapping("/calls/session")
    @SendToUser(
            value = "/queue/call-session",
            broadcast = false
    )
    public Map<String, String> getSocketSession(
            Principal principal,
            SimpMessageHeaderAccessor accessor
    ) {
        getUserId(principal);

        return Map.of(
                "socketSessionId",
                getSocketSessionId(accessor)
        );
    }

    @MessageMapping("/calls/accept")
    public void acceptCall(
            @Valid
            @Payload
            CallActionRequestDTO requestDTO,

            Principal principal,

            SimpMessageHeaderAccessor accessor
    ) {
        callSessionService.acceptCall(
                requestDTO.callSessionId(),
                getUserId(principal),
                getSocketSessionId(accessor)
        );
    }

    @MessageMapping("/calls/reject")
    public void rejectCall(
            @Valid
            @Payload
            CallActionRequestDTO requestDTO,

            Principal principal
    ) {
        /*
         * Từ chối vẫn áp dụng cho toàn bộ tài khoản.
         */
        callSessionService.rejectCall(
                requestDTO.callSessionId(),
                getUserId(principal)
        );
    }

    @MessageMapping("/calls/cancel")
    public void cancelCall(
            @Valid
            @Payload
            CallActionRequestDTO requestDTO,

            Principal principal,

            SimpMessageHeaderAccessor accessor
    ) {
        callSessionService.cancelCall(
                requestDTO.callSessionId(),
                getUserId(principal),
                getSocketSessionId(accessor)
        );
    }

    @MessageMapping("/calls/end")
    public void endCall(
            @Valid
            @Payload
            CallActionRequestDTO requestDTO,

            Principal principal,

            SimpMessageHeaderAccessor accessor
    ) {
        callSessionService.endCall(
                requestDTO.callSessionId(),
                getUserId(principal),
                getSocketSessionId(accessor)
        );
    }

    @MessageMapping("/calls/signal")
    public void signal(
            @Valid
            @Payload
            CallSignalRequestDTO requestDTO,

            Principal principal,

            SimpMessageHeaderAccessor accessor
    ) {
        callSessionService.forwardSignal(
                requestDTO,
                getUserId(principal),
                getSocketSessionId(accessor)
        );
    }

    private String getSocketSessionId(
            SimpMessageHeaderAccessor accessor
    ) {
        String sessionId =
                accessor.getSessionId();

        if (sessionId == null
                || sessionId.isBlank()) {

            throw new IllegalArgumentException(
                    "Không xác định được phiên WebSocket"
            );
        }

        return sessionId;
    }

    private Long getUserId(
            Principal principal
    ) {
        if (principal == null
                || principal.getName() == null) {

            throw new IllegalArgumentException(
                    "WebSocket chưa xác thực"
            );
        }

        try {
            return Long.valueOf(
                    principal.getName()
            );

        } catch (NumberFormatException exception) {

            throw new IllegalArgumentException(
                    "WebSocket principal không chứa authId hợp lệ"
            );
        }
    }
}