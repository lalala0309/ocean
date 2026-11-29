package com.call_service.security;

import java.util.List;
import java.util.Set;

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

    private static final Set<String>
            ALLOWED_SUBSCRIPTIONS = Set.of(

                    "/user/queue/call-events",

                    "/user/queue/call-signals",

                    "/user/queue/call-errors",

                    "/user/queue/call-session"
            );

    private static final Set<String>
            ALLOWED_SEND_DESTINATIONS = Set.of(

                    "/app/calls/session",

                    "/app/calls/accept",

                    "/app/calls/reject",

                    "/app/calls/cancel",

                    "/app/calls/end",

                    "/app/calls/signal"
            );

    @Override
    public Message<?> preSend(
            Message<?> message,
            MessageChannel channel
    ) {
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

        /*
         * Xác thực JWT khi mở kết nối.
         */
        if (StompCommand.CONNECT.equals(command)
                || StompCommand.STOMP.equals(command)) {

            authenticateConnect(accessor);

            return message;
        }

        /*
         * Kiểm tra quyền subscribe.
         */
        if (StompCommand.SUBSCRIBE.equals(command)) {

            assertAuthenticated(
                    accessor,
                    "SUBSCRIBE"
            );

            String destination =
                    accessor.getDestination();

            if (destination == null
                    || !ALLOWED_SUBSCRIPTIONS.contains(
                            destination
                    )) {

                throw new IllegalArgumentException(
                        "Không có quyền subscribe destination này"
                );
            }

            log.debug(
                    "STOMP SUBSCRIBE user={}, sessionId={}, destination={}",
                    accessor.getUser().getName(),
                    accessor.getSessionId(),
                    destination
            );

            return message;
        }

        /*
         * Kiểm tra quyền gửi message.
         */
        if (StompCommand.SEND.equals(command)) {

            assertAuthenticated(
                    accessor,
                    "SEND"
            );

            String destination =
                    accessor.getDestination();

            if (destination == null
                    || !ALLOWED_SEND_DESTINATIONS.contains(
                            destination
                    )) {

                throw new IllegalArgumentException(
                        "Không có quyền gửi đến destination này"
                );
            }

            log.debug(
                    "STOMP SEND user={}, sessionId={}, destination={}",
                    accessor.getUser().getName(),
                    accessor.getSessionId(),
                    destination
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

        UsernamePasswordAuthenticationToken
                authentication =
                new UsernamePasswordAuthenticationToken(
                        authId.toString(),
                        null,
                        List.of()
                );

        accessor.setUser(
                authentication
        );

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
                    "STOMP {} bị từ chối: sessionId={}, destination={}",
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