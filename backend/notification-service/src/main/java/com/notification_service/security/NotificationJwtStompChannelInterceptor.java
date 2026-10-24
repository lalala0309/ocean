package com.notification_service.security;

import java.util.Collections;
import java.util.List;

import org.springframework.lang.NonNull;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;

import com.notification_service.security.jwt.JwtService;

import lombok.RequiredArgsConstructor;


@Component
@RequiredArgsConstructor
public class NotificationJwtStompChannelInterceptor
        implements ChannelInterceptor {

    private final JwtService jwtService;


    @Override
    public Message<?> preSend(
            @NonNull Message<?> message,
            @NonNull MessageChannel channel
    ) {

        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(
                        message,
                        StompHeaderAccessor.class
                );


        if (accessor == null) {
            return message;
        }


        // =====================================================
        // CHỈ AUTHENTICATE KHI STOMP CONNECT
        // =====================================================

        if (
                StompCommand.CONNECT.equals(
                        accessor.getCommand()
                )
        ) {

            String token =
                    extractBearerToken(
                            accessor
                    );


            Long authId;

            try {

                authId =
                        jwtService.extractAuthId(
                                token
                        );

            } catch (Exception exception) {

                throw new IllegalArgumentException(
                        "JWT WebSocket không hợp lệ.",
                        exception
                );
            }


            if (authId == null) {

                throw new IllegalArgumentException(
                        "Không xác định được authId từ JWT."
                );
            }


            // =================================================
            // WEBSOCKET PRINCIPAL
            // =================================================
            //
            // Principal name = authId
            //
            // Ví dụ customer:
            //
            // authId = 36
            //
            // Khi Notification Service gọi:
            //
            // convertAndSendToUser(
            //      "36",
            //      "/queue/notifications",
            //      payload
            // )
            //
            // Spring sẽ gửi đúng tới:
            //
            // /user/queue/notifications
            // =================================================

            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(
                            String.valueOf(
                                    authId
                            ),
                            null,
                            Collections.emptyList()
                    );


            accessor.setUser(
                    authentication
            );
        }


        return message;
    }


    // =========================================================
    // EXTRACT TOKEN FROM STOMP CONNECT HEADER
    // =========================================================

    private String extractBearerToken(
            StompHeaderAccessor accessor
    ) {

        List<String> authorizationHeaders =
                accessor.getNativeHeader(
                        "Authorization"
                );


        if (
                authorizationHeaders == null
                ||
                authorizationHeaders.isEmpty()
        ) {

            throw new IllegalArgumentException(
                    "Thiếu Authorization trong STOMP CONNECT."
            );
        }


        String authorization =
                authorizationHeaders.get(0);


        if (
                authorization == null
                ||
                !authorization.startsWith(
                        "Bearer "
                )
        ) {

            throw new IllegalArgumentException(
                    "Authorization WebSocket không hợp lệ."
            );
        }


        String token =
                authorization
                        .substring(7)
                        .trim();


        if (token.isBlank()) {

            throw new IllegalArgumentException(
                    "JWT WebSocket không được để trống."
            );
        }


        return token;
    }
}