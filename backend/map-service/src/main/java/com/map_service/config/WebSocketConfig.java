package com.map_service.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

import com.map_service.security.websocket.JwtStompChannelInterceptor;

import lombok.RequiredArgsConstructor;

/**
 * Cấu hình WebSocket STOMP cho Map Live.
 *
 * Luồng:
 * Web connect: /ws-map
 * Mobile connect: /ws-map-native
 * Client gửi GPS: /app/tracking/location
 * Customer nhận realtime: /topic/tracking/{bookingId}
 */
@Configuration
@EnableWebSocketMessageBroker
@RequiredArgsConstructor
public class WebSocketConfig
        implements WebSocketMessageBrokerConfigurer {

    private final JwtStompChannelInterceptor jwtStompChannelInterceptor;

    /**
     * Đăng ký WebSocket endpoint.
     * Cho phép kết nối từ mọi origin.
     */
    @Override
    public void registerStompEndpoints(
            StompEndpointRegistry registry) {

        // Web frontend - SockJS
        registry.addEndpoint("/ws-map")
                .setAllowedOriginPatterns("*")
                .withSockJS()
                .setSuppressCors(true);

        // Mobile - Native WebSocket
        registry.addEndpoint("/ws-map-native")
                .setAllowedOriginPatterns("*");
    }

    /**
     * Cấu hình đường gửi và nhận message.
     */
    @Override
    public void configureMessageBroker(
            MessageBrokerRegistry registry) {

        // Client subscribe nhận dữ liệu realtime
        registry.enableSimpleBroker("/topic");

        // Client gửi message lên backend
        registry.setApplicationDestinationPrefixes("/app");
    }

    /**
     * Kiểm tra JWT đối với kết nối WebSocket.
     */
    @Override
    public void configureClientInboundChannel(
            ChannelRegistration registration) {

        registration.interceptors(
                jwtStompChannelInterceptor);
    }
}
