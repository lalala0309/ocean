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
 * Frontend connect: /ws-map
 * Frontend gửi GPS: /app/tracking/location
 * Customer nhận realtime: /topic/tracking/{bookingId}
 */
@Configuration
@EnableWebSocketMessageBroker
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    private final JwtStompChannelInterceptor jwtStompChannelInterceptor;

    /**
     * Endpoint để frontend kết nối WebSocket.
     */
    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {

        // Web frontend - SockJS
        registry.addEndpoint("/ws-map")
                .setAllowedOriginPatterns("http://localhost:5173")
                .withSockJS()
                .setSuppressCors(true);

        // Mobile - Native WebSocket
        registry.addEndpoint("/ws-map-native")
                .setAllowedOriginPatterns("*");
    }

    /**
     * Cấu hình đường gửi/nhận message.
     */
    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {

        /**
         * Client subscribe từ /topic.
         *
         * Ví dụ:
         * /topic/tracking/1
         */
        registry.enableSimpleBroker("/topic");

        /**
         * Client gửi message lên backend qua /app.
         *
         * Ví dụ:
         * frontend gửi tới /app/tracking/location
         * thì backend bắt bằng @MessageMapping("/tracking/location")
         */
        registry.setApplicationDestinationPrefixes("/app");
    }

    /**
     * Gắn interceptor để kiểm tra JWT lúc CONNECT WebSocket.
     *
     * Nếu thiếu token hoặc token sai,
     * client sẽ không connect WebSocket thành công.
     */
    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(jwtStompChannelInterceptor);
    }
}