package com.map_service.security.websocket;

import java.security.Principal;

/**
 * Principal dùng riêng cho WebSocket.
 *
 * REST API dùng @AuthenticationPrincipal JwtUser.
 * Nhưng WebSocket STOMP không tự dùng được @AuthenticationPrincipal như REST.
 *
 * Vì vậy ta tự tạo Principal này để lưu userId lấy từ JWT token.
 */
public class JwtStompPrincipal implements Principal {

    // userId thật lấy từ token
    private final Long userId;

    public JwtStompPrincipal(Long userId) {
        this.userId = userId;
    }

    /**
     * Spring WebSocket sẽ gọi getName().
     * Trong controller ta có thể dùng:
     *
     * Long currentUserId = Long.valueOf(principal.getName());
     */
    @Override
    public String getName() {
        return String.valueOf(userId);
    }

    public Long getUserId() {
        return userId;
    }
}