package com.call_service.controller;

import java.security.Principal;

import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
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

    /**
     * Receiver nhận cuộc gọi.
     *
     * Frontend gửi đến:
     * /app/calls/accept
     */
    @MessageMapping("/calls/accept")
    public void acceptCall(
            @Valid
            @Payload
            CallActionRequestDTO requestDTO,

            Principal principal
    ) {
        callSessionService.acceptCall(
                requestDTO.callSessionId(),
                getUserId(principal)
        );
    }

    /**
     * Receiver từ chối cuộc gọi.
     *
     * Frontend gửi đến:
     * /app/calls/reject
     */
    @MessageMapping("/calls/reject")
    public void rejectCall(
            @Valid
            @Payload
            CallActionRequestDTO requestDTO,

            Principal principal
    ) {
        callSessionService.rejectCall(
                requestDTO.callSessionId(),
                getUserId(principal)
        );
    }

    /**
     * Caller hủy khi cuộc gọi đang đổ chuông.
     *
     * Frontend gửi đến:
     * /app/calls/cancel
     */
    @MessageMapping("/calls/cancel")
    public void cancelCall(
            @Valid
            @Payload
            CallActionRequestDTO requestDTO,

            Principal principal
    ) {
        callSessionService.cancelCall(
                requestDTO.callSessionId(),
                getUserId(principal)
        );
    }

    /**
     * Một trong hai bên kết thúc cuộc gọi đã nhận.
     *
     * Frontend gửi đến:
     * /app/calls/end
     */
    @MessageMapping("/calls/end")
    public void endCall(
            @Valid
            @Payload
            CallActionRequestDTO requestDTO,

            Principal principal
    ) {
        callSessionService.endCall(
                requestDTO.callSessionId(),
                getUserId(principal)
        );
    }

    /**
     * Chuyển tiếp WebRTC:
     * OFFER, ANSWER, ICE_CANDIDATE.
     */
    @MessageMapping("/calls/signal")
    public void signal(
            @Valid
            @Payload
            CallSignalRequestDTO requestDTO,

            Principal principal
    ) {
        callSessionService.forwardSignal(
                requestDTO,
                getUserId(principal)
        );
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