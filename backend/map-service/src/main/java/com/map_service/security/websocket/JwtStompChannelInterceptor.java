package com.map_service.security.websocket;

import com.map_service.security.jwt.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.stereotype.Component;

/**
 * Interceptor chạy trước khi message STOMP đi vào controller.
 *
 * Nhiệm vụ:
 * - Bắt sự kiện CONNECT WebSocket
 * - Đọc token từ header Authorization
 * - Giải mã token lấy userId
 * - Gán userId vào Principal
 *
 * Sau đó trong WebSocket controller có thể dùng Principal giống như user đăng nhập.
 */
@Component
@RequiredArgsConstructor
public class JwtStompChannelInterceptor implements ChannelInterceptor {

    private final JwtService jwtService;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {

        // Lấy accessor để đọc thông tin STOMP header
        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);

        if (accessor == null) {
            return message;
        }

        /**
         * Chỉ kiểm tra token lúc client CONNECT.
         *
         * Không cần kiểm tra token ở từng message GPS,
         * vì khi CONNECT thành công thì Principal đã được gắn vào session WebSocket.
         */
        if (StompCommand.CONNECT.equals(accessor.getCommand())) {

            // Frontend sẽ gửi:
            // connectHeaders: { Authorization: `Bearer ${token}` }
            String authHeader = accessor.getFirstNativeHeader("Authorization");

            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                throw new RuntimeException("Thiếu JWT token khi kết nối WebSocket");
            }

            // Cắt chữ "Bearer "
            String token = authHeader.substring(7);

            /**
             * Hàm này phải lấy được authId/userId từ JWT.
             *
             * Nếu JwtService của bạn đang dùng tên hàm khác,
             * ví dụ extractUserId(), getAuthIdFromToken(),
             * thì đổi dòng này cho đúng.
             */
            Long userId = jwtService.extractAuthId(token);

            if (userId == null) {
                throw new RuntimeException("JWT WebSocket không hợp lệ");
            }

            /**
             * Gán user vào WebSocket session.
             *
             * Sau bước này, ở controller có thể nhận:
             *
             * public void receiveLocation(..., Principal principal)
             */
            accessor.setUser(new JwtStompPrincipal(userId));
        }

        return message;
    }
}