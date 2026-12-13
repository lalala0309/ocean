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

    private final NotificationJwtStompChannelInterceptor jwtStompChannelInterceptor;

    // Đọc danh sách Origin được phép từ cấu hình môi trường.
    @Value("${websocket.allowed-origin-patterns:*}")
    private String allowedOriginPatterns;

    // =====================================================
    // MESSAGE BROKER
    // =====================================================

    @Override
    public void configureMessageBroker(
            MessageBrokerRegistry registry) {

        /*
         * Client subscribe:
         *
         * /user/queue/notifications
         */
        registry.enableSimpleBroker(
                "/queue");

        /*
         * Nếu sau này client gửi message lên server
         * thì dùng /app/...
         */
        registry.setApplicationDestinationPrefixes(
                "/app");

        /*
         * User destination:
         *
         * /user/queue/notifications
         */
        registry.setUserDestinationPrefix(
                "/user");
    }

    // =====================================================
    // WEBSOCKET ENDPOINTS
    // =====================================================

    @Override
    public void registerStompEndpoints(
            StompEndpointRegistry registry) {

        String[] origins = parseAllowedOriginPatterns();

        /*
         * =====================================================
         * WEB - SOCKJS
         * =====================================================
         *
         * SỬA: Không hardcode Origin localhost.
         *
         * Sử dụng danh sách Origin từ cấu hình môi trường,
         * hỗ trợ cả Local Development và Kubernetes.
         */
        registry.addEndpoint("/ws-notifications")
                .setAllowedOriginPatterns(origins)
                .withSockJS()
                .setSuppressCors(true);

        /*
         * =====================================================
         * MOBILE - NATIVE WEBSOCKET
         * =====================================================
         *
         * React Native sử dụng WebSocket trực tiếp.
         * Giữ nguyên cấu hình Origin từ môi trường.
         */
        registry.addEndpoint(
                "/ws-notifications-native")
                .setAllowedOriginPatterns(
                        origins);
    }

    // =====================================================
    // JWT AUTHENTICATION
    // =====================================================

    @Override
    public void configureClientInboundChannel(
            ChannelRegistration registration) {

        registration.interceptors(
                jwtStompChannelInterceptor);
    }

    // =====================================================
    // PARSE ALLOWED ORIGIN PATTERNS
    // =====================================================

    private String[] parseAllowedOriginPatterns() {

        return Arrays.stream(
                allowedOriginPatterns.split(
                        ","))
                .map(
                        String::trim)
                .filter(
                        value -> !value.isBlank())
                .toArray(
                        String[]::new);
    }
}
