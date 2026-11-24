package com.chat_service.config;

import java.util.List;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import com.chat_service.service.PresenceService;

import lombok.RequiredArgsConstructor;

@Configuration
@EnableWebSocketMessageBroker
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    private final ObjectProvider<PresenceService> presenceServiceProvider;

    /*
     * ========================================================
     * WEBSOCKET ENDPOINT CONFIG
     * ========================================================
     */

    @Value("${websocket.endpoint}")
    private String websocketEndpoint;

    @Value("${websocket.native-endpoint}")
    private String nativeWebsocketEndpoint;

    /*
     * ========================================================
     * MESSAGE BROKER CONFIG
     * ========================================================
     */

    @Value("${websocket.broker-prefix}")
    private String brokerPrefix;

    @Value("${websocket.application-prefix}")
    private String applicationPrefix;

    /*
     * ========================================================
     * CORS CONFIG
     * ========================================================
     */

    @Value("${websocket.allowed-origin-pattern}")
    private String allowedOriginPattern;

    /*
     * ========================================================
     * STOMP ENDPOINTS
     * ========================================================
     */
    @Override
    public void registerStompEndpoints(
            StompEndpointRegistry registry) {

        /*
         * Web frontend - SockJS.
         */
        registry
                .addEndpoint(websocketEndpoint)
                .setAllowedOriginPatterns(allowedOriginPattern)
                .withSockJS();

        /*
         * Mobile / Native WebSocket.
         */
        registry
                .addEndpoint(nativeWebsocketEndpoint)
                .setAllowedOriginPatterns(allowedOriginPattern);
    }

    /*
     * ========================================================
     * MESSAGE BROKER
     * ========================================================
     */
    @Override
    public void configureMessageBroker(
            MessageBrokerRegistry registry) {

        registry.enableSimpleBroker(
                brokerPrefix);

        registry.setApplicationDestinationPrefixes(
                applicationPrefix);
    }

    /*
     * ========================================================
     * CLIENT INBOUND CHANNEL
     * ========================================================
     */
    @Override
    public void configureClientInboundChannel(
            ChannelRegistration registration) {

        registration.interceptors(
                new ChannelInterceptor() {

                    @Override
                    public Message<?> preSend(
                            Message<?> message,
                            MessageChannel channel) {

                        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(message);

                        /*
                         * ====================================================
                         * CONNECT
                         * ====================================================
                         */
                        if (StompCommand.CONNECT.equals(
                                accessor.getCommand())) {

                            List<String> userIdHeaders = accessor.getNativeHeader(
                                    "userId");

                            if (userIdHeaders != null
                                    && !userIdHeaders.isEmpty()) {

                                Long userId = Long.valueOf(
                                        userIdHeaders.get(0));

                                String sessionId = accessor.getSessionId();

                                if (sessionId != null) {

                                    presenceServiceProvider
                                            .getObject()
                                            .connect(
                                                    sessionId,
                                                    userId);
                                }
                            }
                        }

                        return message;
                    }
                });
    }

    /*
     * ========================================================
     * SESSION DISCONNECT
     * ========================================================
     *
     * Dùng SessionDisconnectEvent thay vì chỉ dựa vào
     * STOMP DISCONNECT.
     *
     * Như vậy kể cả browser đóng tab hoặc mất kết nối,
     * presence vẫn được cập nhật OFFLINE.
     */
    @EventListener
    public void handleSessionDisconnect(
            SessionDisconnectEvent event) {

        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(
                event.getMessage());

        String sessionId = accessor.getSessionId();

        if (sessionId != null) {

            presenceServiceProvider
                    .getObject()
                    .disconnect(
                            sessionId);
        }
    }
}
