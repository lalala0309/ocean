package com.call_service.security;

import java.util.List;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;

import com.call_service.security.jwt.StompJwtTokenService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class StompAuthChannelInterceptor
        implements ChannelInterceptor {

    private final StompJwtTokenService
            stompJwtTokenService;

    @Override
    public Message<?> preSend(
            Message<?> message,
            MessageChannel channel
    ) {
        /*
         * Không dùng StompHeaderAccessor.wrap(message).
         *
         * Phải lấy accessor hiện có của message để giữ nguyên:
         * - sessionId
         * - simpUser
         * - subscription
         * - destination
         */
        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(
                        message,
                        StompHeaderAccessor.class
                );

        if (accessor == null) {
            return message;
        }

        StompCommand command =
                accessor.getCommand();

        if (command == null) {
            return message;
        }

        if (StompCommand.CONNECT.equals(command)) {
            authenticateConnect(accessor);

            return message;
        }

        if (StompCommand.SUBSCRIBE.equals(command)) {
            assertAuthenticated(
                    accessor,
                    "SUBSCRIBE"
            );

            log.info(
                    "STOMP SUBSCRIBE user={}, sessionId={}, destination={}",
                    accessor.getUser().getName(),
                    accessor.getSessionId(),
                    accessor.getDestination()
            );

            return message;
        }

        if (StompCommand.SEND.equals(command)) {
            assertAuthenticated(
                    accessor,
                    "SEND"
            );

            log.info(
                    "STOMP SEND user={}, sessionId={}, destination={}",
                    accessor.getUser().getName(),
                    accessor.getSessionId(),
                    accessor.getDestination()
            );

            return message;
        }

        return message;
    }

    private void authenticateConnect(
            StompHeaderAccessor accessor
    ) {
        String authorizationHeader =
                accessor.getFirstNativeHeader(
                        "Authorization"
                );

        /*
         * Hỗ trợ cả trường hợp frontend gửi chữ thường.
         */
        if (authorizationHeader == null) {
            authorizationHeader =
                    accessor.getFirstNativeHeader(
                            "authorization"
                    );
        }

        Long authId =
                stompJwtTokenService.extractAuthId(
                        authorizationHeader
                );

        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(
                        authId.toString(),
                        null,
                        List.of()
                );

        accessor.setUser(authentication);

        log.info(
                "STOMP CONNECT authenticated authId={}, sessionId={}",
                authId,
                accessor.getSessionId()
        );
    }

    private void assertAuthenticated(
            StompHeaderAccessor accessor,
            String commandName
    ) {
        if (accessor.getUser() == null) {
            log.warn(
                    "STOMP {} bị từ chối: sessionId={}, destination={}, user=null",
                    commandName,
                    accessor.getSessionId(),
                    accessor.getDestination()
            );

            throw new IllegalStateException(
                    "WebSocket chưa xác thực"
            );
        }
    }
}