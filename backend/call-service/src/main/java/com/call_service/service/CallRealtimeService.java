package com.call_service.service;

import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessageType;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.user.SimpSession;
import org.springframework.messaging.simp.user.SimpUser;
import org.springframework.messaging.simp.user.SimpUserRegistry;

import org.springframework.stereotype.Service;

import com.call_service.dto.CallRealtimeEventDTO;
import com.call_service.dto.CallSessionResponseDTO;
import com.call_service.dto.CallSignalResponseDTO;
import com.call_service.entity.CallEventType;
import com.call_service.exception.CallForbiddenException;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class CallRealtimeService {

    private final SimpMessagingTemplate messagingTemplate;

    private final SimpUserRegistry simpUserRegistry;

    /*
     * Kiểm tra session WebSocket có thuộc tài khoản không.
     */
        public void assertSocketSession(
                Long userId,
                String socketSessionId
        ) {

        if (!hasSocketSession(
                userId,
                socketSessionId
        )) {

                SimpUser user =
                        userId == null
                                ? null
                                : simpUserRegistry.getUser(
                                        userId.toString()
                                );

                log.warn(
                        "CALL SESSION CHECK FAILED: "
                                + "userId={}, "
                                + "requestedSession={}, "
                                + "userConnected={}, "
                                + "activeSessions={}, "
                                + "connectedUserCount={}",
                        userId,
                        socketSessionId,
                        user != null,
                        user == null
                                ? java.util.List.of()
                                : user.getSessions()
                                        .stream()
                                        .map(SimpSession::getId)
                                        .toList(),
                        simpUserRegistry.getUserCount()
                );

                throw new CallForbiddenException(
                        "Phiên kết nối cuộc gọi không hợp lệ"
                );
        }
        }

    public boolean hasSocketSession(
            Long userId,
            String socketSessionId
    ) {
        if (userId == null
                || socketSessionId == null
                || socketSessionId.isBlank()) {

            return false;
        }

        SimpUser user =
                simpUserRegistry.getUser(
                        userId.toString()
                );

        return user != null
                && user.getSession(socketSessionId) != null;
    }

    /*
     * Gửi sự kiện đến tất cả thiết bị của tài khoản.
     *
     * Sử dụng cho:
     * INCOMING_CALL, CALL_MISSED,
     * CALL_REJECTED, CALL_CANCELLED, CALL_ENDED.
     */
    public void sendCallEvent(
            Long userId,
            CallEventType eventType,
            CallSessionResponseDTO callDTO
    ) {
        CallRealtimeEventDTO eventDTO =
                new CallRealtimeEventDTO(
                        eventType,
                        callDTO
                );

        messagingTemplate.convertAndSendToUser(
                userId.toString(),
                "/queue/call-events",
                eventDTO
        );
    }

    /*
     * Chỉ gửi sự kiện đến một session.
     */
    public void sendCallEventToSession(
            Long userId,
            String socketSessionId,
            CallEventType eventType,
            CallSessionResponseDTO callDTO
    ) {
        CallRealtimeEventDTO eventDTO =
                new CallRealtimeEventDTO(
                        eventType,
                        callDTO
                );

        sendToSession(
                userId,
                socketSessionId,
                "/queue/call-events",
                eventDTO
        );
    }

    /*
     * Gửi sự kiện đến những thiết bị còn lại.
     *
     * Không gửi đến thiết bị đã bắt máy.
     */
    public void sendCallEventToOtherSessions(
            Long userId,
            String excludedSessionId,
            CallEventType eventType,
            CallSessionResponseDTO callDTO
    ) {
        SimpUser user =
                simpUserRegistry.getUser(
                        userId.toString()
                );

        if (user == null) {
            return;
        }

        for (SimpSession session : user.getSessions()) {

            String sessionId =
                    session.getId();

            if (sessionId.equals(
                    excludedSessionId
            )) {
                continue;
            }

            sendCallEventToSession(
                    userId,
                    sessionId,
                    eventType,
                    callDTO
            );
        }
    }

    /*
     * Chỉ chuyển tiếp WebRTC đến thiết bị đang gọi.
     */
    public void sendSignalToSession(
            Long userId,
            String socketSessionId,
            CallSignalResponseDTO signalDTO
    ) {
        sendToSession(
                userId,
                socketSessionId,
                "/queue/call-signals",
                signalDTO
        );
    }

    private void sendToSession(
            Long userId,
            String socketSessionId,
            String destination,
            Object payload
    ) {
        if (!hasSocketSession(
                userId,
                socketSessionId
        )) {
            return;
        }

        SimpMessageHeaderAccessor headers =
                SimpMessageHeaderAccessor.create(
                        SimpMessageType.MESSAGE
                );

        headers.setSessionId(
                socketSessionId
        );

        headers.setLeaveMutable(true);

        /*
         * Dùng chính sessionId làm đích định tuyến.
         * Tránh trường hợp một session đã disconnect
         * nhưng tin nhắn lại được gửi đến session khác.
         */
        messagingTemplate.convertAndSendToUser(
                socketSessionId,
                destination,
                payload,
                headers.getMessageHeaders()
        );
    }
}