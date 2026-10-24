package com.notification_service.config;

import java.util.Arrays;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

import com.notification_service.security.NotificationJwtStompChannelInterceptor;

import lombok.RequiredArgsConstructor;


@Configuration
@EnableWebSocketMessageBroker
@RequiredArgsConstructor
public class NotificationWebSocketConfig
        implements WebSocketMessageBrokerConfigurer {

    private final NotificationJwtStompChannelInterceptor
            jwtStompChannelInterceptor;


    @Value(
        "${websocket.allowed-origin-patterns:http://localhost:*}"
    )
    private String allowedOriginPatterns;


    @Override
    public void configureMessageBroker(
            MessageBrokerRegistry registry
    ) {

        /*
         * Client subscribe:
         *
         * /user/queue/notifications
         */
        registry.enableSimpleBroker(
                "/queue"
        );


        /*
         * Nếu sau này client gửi message lên server
         * thì dùng /app/...
         */
        registry.setApplicationDestinationPrefixes(
                "/app"
        );


        /*
         * User destination:
         *
         * /user/queue/notifications
         */
        registry.setUserDestinationPrefix(
                "/user"
        );
    }


    @Override
    public void registerStompEndpoints(
            StompEndpointRegistry registry
    ) {

        String[] origins =
                parseAllowedOriginPatterns();


        /*
         * =====================================================
         * WEB
         * =====================================================
         *
         * React Web dùng SockJS:
         *
         * http://localhost:8080/ws-notifications
         */
        registry.addEndpoint("/ws-notifications")
                .setAllowedOriginPatterns("http://localhost:*")
                .withSockJS()
                .setSuppressCors(true);


        /*
         * =====================================================
         * MOBILE / NATIVE WEBSOCKET
         * =====================================================
         *
         * React Native dùng:
         *
         * ws://localhost:8080/ws-notifications-native
         */
        registry.addEndpoint(
                        "/ws-notifications-native"
                )
                .setAllowedOriginPatterns(
                        origins
                );
    }


    @Override
    public void configureClientInboundChannel(
            ChannelRegistration registration
    ) {

        registration.interceptors(
                jwtStompChannelInterceptor
        );
    }


    private String[] parseAllowedOriginPatterns() {

        return Arrays.stream(
                        allowedOriginPatterns.split(
                                ","
                        )
                )
                .map(
                        String::trim
                )
                .filter(
                        value ->
                                !value.isBlank()
                )
                .toArray(
                        String[]::new
                );
    }
}