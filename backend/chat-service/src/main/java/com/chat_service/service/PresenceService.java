package com.chat_service.service;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import com.chat_service.dto.websocket.ChatPresenceEvent;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PresenceService {

    private final SimpMessagingTemplate messagingTemplate;

    /*
     * ========================================================
     * WEBSOCKET TOPIC PREFIX
     * ========================================================
     */

    @Value("${websocket.topic-prefix}")
    private String topicPrefix;

    /*
     * ========================================================
     * ACTIVE SESSION STORAGE
     * ========================================================
     */

    private final Map<String, Long> sessionUsers = new ConcurrentHashMap<>();

    private final Map<Long, Set<String>> userSessions = new ConcurrentHashMap<>();

    private final Map<Long, LocalDateTime> lastActiveTimes = new ConcurrentHashMap<>();

    /*
     * ========================================================
     * CONNECT
     * ========================================================
     */
    public void connect(
            String sessionId,
            Long userId) {

        LocalDateTime now = LocalDateTime.now();

        sessionUsers.put(
                sessionId,
                userId);

        Set<String> sessions = userSessions.computeIfAbsent(
                userId,
                key -> ConcurrentHashMap.newKeySet());

        boolean wasOffline = sessions.isEmpty();

        sessions.add(
                sessionId);

        lastActiveTimes.put(
                userId,
                now);

        if (wasOffline) {

            sendPresenceEvent(
                    userId,
                    "ONLINE",
                    now);
        }
    }

    /*
     * ========================================================
     * DISCONNECT
     * ========================================================
     */
    public void disconnect(
            String sessionId) {

        Long userId = sessionUsers.remove(
                sessionId);

        if (userId == null) {
            return;
        }

        Set<String> sessions = userSessions.get(
                userId);

        if (sessions == null) {
            return;
        }

        sessions.remove(
                sessionId);

        LocalDateTime now = LocalDateTime.now();

        lastActiveTimes.put(
                userId,
                now);

        if (sessions.isEmpty()) {

            userSessions.remove(
                    userId);

            sendPresenceEvent(
                    userId,
                    "OFFLINE",
                    now);
        }
    }

    /*
     * ========================================================
     * FORCE ONLINE
     * ========================================================
     */
    public void userOnline(
            Long userId) {

        LocalDateTime now = LocalDateTime.now();

        lastActiveTimes.put(
                userId,
                now);

        sendPresenceEvent(
                userId,
                "ONLINE",
                now);
    }

    /*
     * ========================================================
     * FORCE OFFLINE
     * ========================================================
     */
    public void userOffline(
            Long userId) {

        LocalDateTime now = LocalDateTime.now();

        Set<String> sessions = userSessions.remove(
                userId);

        if (sessions != null) {

            for (String sessionId : sessions) {

                sessionUsers.remove(
                        sessionId);
            }
        }

        lastActiveTimes.put(
                userId,
                now);

        sendPresenceEvent(
                userId,
                "OFFLINE",
                now);
    }

    /*
     * ========================================================
     * ONLINE STATUS
     * ========================================================
     */
    public boolean isOnline(
            Long userId) {

        Set<String> sessions = userSessions.get(
                userId);

        return sessions != null
                && !sessions.isEmpty();
    }

    /*
     * ========================================================
     * SEND PRESENCE EVENT
     * ========================================================
     */
    private void sendPresenceEvent(
            Long userId,
            String status,
            LocalDateTime time) {

        ChatPresenceEvent event = ChatPresenceEvent.builder()
                .userId(userId)
                .status(status)
                .lastActiveAt(time)
                .build();

        messagingTemplate.convertAndSend(
                topicPrefix + "/presence",
                event);
    }

    /*
     * ========================================================
     * LAST ACTIVE
     * ========================================================
     */
    public LocalDateTime getLastActiveAt(
            Long userId) {

        return lastActiveTimes.get(
                userId);
    }
}
