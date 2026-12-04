package com.chat_service.service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import com.chat_service.dto.websocket.ChatPresenceEvent;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PresenceService {
    /** Phát sự kiện STOMP đến client. */
    private final SimpMessagingTemplate messagingTemplate;

    /** Tiền tố topic WebSocket lấy từ cấu hình. */
    @Value("${websocket.topic-prefix}")
    private String topicPrefix;

    // Compound session updates must be atomic, not merely individual map
    // operations.
    // These maps are accessed only by synchronized public methods.
    /** Ánh xạ session sang user; truy cập dưới khóa đồng bộ. */
    private final Map<String, Long> sessionUsers = new HashMap<>();
    /** Tập session của mỗi user, hỗ trợ nhiều tab. */
    private final Map<Long, Set<String>> userSessions = new HashMap<>();
    /** Thời điểm hoạt động gần nhất; giữ hành vi cũ, chưa có TTL. */
    private final Map<Long, LocalDateTime> lastActiveTimes = new HashMap<>();

    /**
     * Đăng ký session; chỉ phát ONLINE khi chuyển từ không có session sang có
     * session.
     */
    public synchronized void connect(String sessionId, Long userId) {
        Long previous = sessionUsers.get(sessionId);
        if (userId.equals(previous)) {
            lastActiveTimes.put(userId, LocalDateTime.now());
            return;
        }
        if (previous != null)
            disconnect(sessionId);

        LocalDateTime now = LocalDateTime.now();
        sessionUsers.put(sessionId, userId);
        Set<String> sessions = userSessions.computeIfAbsent(userId, key -> new HashSet<>());
        boolean wasOffline = sessions.isEmpty();
        sessions.add(sessionId);
        lastActiveTimes.put(userId, now);
        if (wasOffline)
            sendPresenceEvent(userId, "ONLINE", now);
    }

    /** Gỡ session; chỉ phát OFFLINE khi session cuối cùng biến mất. */
    public synchronized void disconnect(String sessionId) {
        Long userId = sessionUsers.remove(sessionId);
        if (userId == null)
            return;
        Set<String> sessions = userSessions.get(userId);
        if (sessions == null)
            return;
        sessions.remove(sessionId);
        LocalDateTime now = LocalDateTime.now();
        lastActiveTimes.put(userId, now);
        if (sessions.isEmpty()) {
            userSessions.remove(userId);
            sendPresenceEvent(userId, "OFFLINE", now);
        }
    }

    /** Phát ONLINE theo yêu cầu, giữ hành vi force online cũ. */
    public synchronized void userOnline(Long userId) {
        LocalDateTime now = LocalDateTime.now();
        lastActiveTimes.put(userId, now);
        sendPresenceEvent(userId, "ONLINE", now);
    }

    /** Xóa các session của user và phát OFFLINE. */
    public synchronized void userOffline(Long userId) {
        LocalDateTime now = LocalDateTime.now();
        Set<String> sessions = userSessions.remove(userId);
        if (sessions != null) {
            for (String sessionId : sessions)
                sessionUsers.remove(sessionId);
        }
        lastActiveTimes.put(userId, now);
        sendPresenceEvent(userId, "OFFLINE", now);
    }

    /** Kiểm tra user còn session hay không. */
    public synchronized boolean isOnline(Long userId) {
        Set<String> sessions = userSessions.get(userId);
        return sessions != null && !sessions.isEmpty();
    }

    /** Lấy thời điểm hoạt động gần nhất trong bộ nhớ Pod. */
    public synchronized LocalDateTime getLastActiveAt(Long userId) {
        return lastActiveTimes.get(userId);
    }

    /** Đóng gói và phát sự kiện trạng thái tới topic presence. */
    private void sendPresenceEvent(Long userId, String status, LocalDateTime time) {
        ChatPresenceEvent event = ChatPresenceEvent.builder()
                .userId(userId).status(status).lastActiveAt(time).build();
        messagingTemplate.convertAndSend(topicPrefix + "/presence", event);
    }
}
