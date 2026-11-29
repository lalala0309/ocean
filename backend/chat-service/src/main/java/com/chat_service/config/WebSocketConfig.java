package com.chat_service.config;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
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

    /*
     * ========================================================
     * SERVICE DEPENDENCY
     * ========================================================
     *
     * Sử dụng ObjectProvider để lấy PresenceService khi cần,
     * tránh khởi tạo dependency sớm và phụ thuộc vòng tròn.
     */
    private final ObjectProvider<PresenceService> presenceServiceProvider;

    /*
     * ========================================================
     * WEBSOCKET ENDPOINT CONFIG
     * ========================================================
     */

    // Endpoint dành cho Web Frontend sử dụng SockJS.
    @Value("${websocket.endpoint}")
    private String websocketEndpoint;

    // Endpoint dành cho Native WebSocket và Mobile.
    @Value("${websocket.native-endpoint}")
    private String nativeWebsocketEndpoint;

    /*
     * ========================================================
     * MESSAGE BROKER CONFIG
     * ========================================================
     */

    // Prefix dành cho các topic mà client đăng ký nhận sự kiện.
    @Value("${websocket.broker-prefix}")
    private String brokerPrefix;

    // Prefix dành cho các message client gửi đến Controller.
    @Value("${websocket.application-prefix}")
    private String applicationPrefix;

    /*
     * ========================================================
     * CORS CONFIG
     * ========================================================
     */

    // Danh sách origin được phép kết nối WebSocket.
    @Value("${websocket.allowed-origin-pattern}")
    private String allowedOriginPattern;

    /*
     * ========================================================
     * STOMP ENDPOINTS
     * ========================================================
     *
     * Đăng ký hai loại kết nối:
     *
     * - SockJS: dành cho Web Frontend.
     * - Native WebSocket: dành cho Mobile hoặc client native.
     *
     * Giữ nguyên endpoint và cấu hình CORS hiện tại.
     */
    @Override
    public void registerStompEndpoints(
            StompEndpointRegistry registry) {

        registry
                .addEndpoint(websocketEndpoint)
                .setAllowedOriginPatterns(allowedOriginPattern)
                .withSockJS();

        registry
                .addEndpoint(nativeWebsocketEndpoint)
                .setAllowedOriginPatterns(allowedOriginPattern);
    }

    /*
     * ========================================================
     * MESSAGE BROKER
     * ========================================================
     *
     * Cấu hình Simple Broker có sẵn của Spring.
     *
     * Không thay đổi kiến trúc, không bổ sung message broker
     * bên ngoài như Redis hoặc RabbitMQ.
     */
    @Override
    public void configureMessageBroker(
            MessageBrokerRegistry registry) {

        registry.enableSimpleBroker(brokerPrefix);

        registry.setApplicationDestinationPrefixes(
                applicationPrefix);
    }

    /*
     * ========================================================
     * CLIENT INBOUND CHANNEL
     * ========================================================
     *
     * Theo dõi message gửi từ client đến WebSocket Server.
     *
     * Chỉ xử lý presence khi nhận STOMP CONNECT.
     * Các loại message khác được chuyển tiếp bình thường.
     *
     * Không thực hiện truy vấn database hoặc gọi Feign
     * bên trong interceptor này.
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
                         * Bỏ qua sớm các message không phải CONNECT,
                         * tránh xử lý presence không cần thiết.
                         */
                        if (!StompCommand.CONNECT.equals(
                                accessor.getCommand())) {

                            return message;
                        }

                        /*
                         * Lấy trực tiếp giá trị đầu tiên của header
                         * userId, không cần khai báo List trung gian.
                         *
                         * Giữ nguyên cơ chế nhận userId hiện tại.
                         */
                        String userIdHeader = accessor.getFirstNativeHeader("userId");

                        if (userIdHeader == null) {
                            return message;
                        }

                        Long userId = Long.valueOf(userIdHeader);

                        String sessionId = accessor.getSessionId();

                        if (sessionId != null) {

                            presenceServiceProvider
                                    .getObject()
                                    .connect(sessionId, userId);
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
     * Đã chuyển trách nhiệm xử lý ngắt kết nối sang:
     *
     * websocket/WebSocketPresenceEventListener.java
     *
     * Không đăng ký thêm SessionDisconnectEvent tại đây
     * để tránh gọi PresenceService.disconnect() trùng lặp.
     */
}
