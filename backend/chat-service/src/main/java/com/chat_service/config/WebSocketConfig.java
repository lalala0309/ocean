package com.chat_service.config;

import java.util.List;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Configuration;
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

import com.chat_service.service.PresenceService;

import lombok.RequiredArgsConstructor;

@Configuration
@EnableWebSocketMessageBroker
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    private final ObjectProvider<PresenceService> presenceServiceProvider;

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {

        // Web frontend - SockJS
        registry.addEndpoint("/ws-chat")
                .setAllowedOriginPatterns("*")
                .withSockJS();

        // Mobile - Native WebSocket
        registry.addEndpoint("/ws-chat-native")
                .setAllowedOriginPatterns("*");
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/topic");
        registry.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(new ChannelInterceptor() {

            @Override
            public Message<?> preSend(
                    Message<?> message,
                    MessageChannel channel
            ) {
                StompHeaderAccessor accessor =
                        StompHeaderAccessor.wrap(message);

                System.out.println(
                        "WS COMMAND = " + accessor.getCommand()
                );

                System.out.println(
                        "WS SESSION = " + accessor.getSessionId()
                );

                System.out.println(
                        "WS USER ID HEADER = "
                                + accessor.getNativeHeader("userId")
                );

                if (
                    StompCommand.CONNECT.equals(
                        accessor.getCommand()
                    )
                ) {
                    List<String> userIdHeaders =
                            accessor.getNativeHeader(
                                    "userId"
                            );

                    if (
                        userIdHeaders != null
                        && !userIdHeaders.isEmpty()
                    ) {
                        Long userId =
                                Long.valueOf(
                                        userIdHeaders.get(0)
                                );

                        String sessionId =
                                accessor.getSessionId();

                        System.out.println(
                                "WS CONNECT USER = " + userId
                        );

                        System.out.println(
                                "WS CONNECT SESSION = "
                                        + sessionId
                        );

                        presenceServiceProvider
                                .getObject()
                                .connect(
                                        sessionId,
                                        userId
                                );

                        System.out.println(
                                "WS PRESENCE CONNECT DONE"
                        );
                    }
                }

                return message;
            }
        });
    }
}
