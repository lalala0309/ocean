package com.chatbot_service.service;

import java.time.LocalDateTime;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.chatbot_service.entity.ChatSession;
import com.chatbot_service.enums.ChatSessionStatus;
import com.chatbot_service.repository.ChatSessionRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ChatSessionService {

    private final ChatSessionRepository chatSessionRepository;

    @Value("${chatbot.session.expiration-hours:24}")
    private long expirationHours;

    @Transactional
    public ChatSession getOrCreateActiveSession(
            Long userId,
            String guestId
    ) {
        if (userId != null) {
            return getOrCreateUserSession(userId);
        }

        String normalizedGuestId =
                normalizeGuestId(guestId);

        return getOrCreateGuestSession(
                normalizedGuestId
        );
    }

    public ChatSession getOrCreateUserSession(
            Long userId
    ) {
        if (userId == null) {
            throw new IllegalArgumentException(
                    "userId không được để trống"
            );
        }

        return chatSessionRepository
                .findFirstByUserIdAndStatusOrderByUpdatedAtDesc(
                        userId,
                        ChatSessionStatus.ACTIVE
                )
                .map(this::reuseOrReplaceExpiredSession)
                .orElseGet(() ->
                        createUserSessionSafely(userId)
                );
    }

    public ChatSession getOrCreateGuestSession(
            String guestId
    ) {
        String normalizedGuestId =
                normalizeGuestId(guestId);

        return chatSessionRepository
                .findFirstByGuestIdAndStatusOrderByUpdatedAtDesc(
                        normalizedGuestId,
                        ChatSessionStatus.ACTIVE
                )
                .map(this::reuseOrReplaceExpiredSession)
                .orElseGet(() ->
                        createGuestSessionSafely(
                                normalizedGuestId
                        )
                );
    }

    private ChatSession reuseOrReplaceExpiredSession(
            ChatSession session
    ) {
        if (session.isExpired()) {
            session.expire();

            /*
             * Phải flush để database cập nhật ACTIVE → EXPIRED
             * trước khi tạo session ACTIVE mới.
             */
            chatSessionRepository.saveAndFlush(session);

            if (session.getUserId() != null) {
                return createUserSessionSafely(
                        session.getUserId()
                );
            }

            return createGuestSessionSafely(
                    session.getGuestId()
            );
        }

        session.touch(expirationHours);

        return chatSessionRepository.saveAndFlush(
                session
        );
    }

    private ChatSession createUserSessionSafely(
            Long userId
    ) {
        try {
            return createUserSession(userId);
        } catch (DataIntegrityViolationException exception) {
            return chatSessionRepository
                    .findFirstByUserIdAndStatusOrderByUpdatedAtDesc(
                            userId,
                            ChatSessionStatus.ACTIVE
                    )
                    .map(this::reuseOrReplaceExpiredSession)
                    .orElseThrow(() -> exception);
        }
    }

    private ChatSession createGuestSessionSafely(
            String guestId
    ) {
        try {
            return createGuestSession(guestId);
        } catch (DataIntegrityViolationException exception) {
            return chatSessionRepository
                    .findFirstByGuestIdAndStatusOrderByUpdatedAtDesc(
                            guestId,
                            ChatSessionStatus.ACTIVE
                    )
                    .map(this::reuseOrReplaceExpiredSession)
                    .orElseThrow(() -> exception);
        }
    }

    private ChatSession createUserSession(
            Long userId
    ) {
        LocalDateTime now =
                LocalDateTime.now();

        ChatSession session =
                ChatSession.builder()
                        .sessionId(
                                UUID.randomUUID()
                                        .toString()
                        )
                        .userId(userId)
                        .guestId(null)
                        .status(
                                ChatSessionStatus.ACTIVE
                        )
                        .draftData("{}")
                        .createdAt(now)
                        .updatedAt(now)
                        .lastActivityAt(now)
                        .expiresAt(
                                now.plusHours(
                                        expirationHours
                                )
                        )
                        .build();

        /*
         * saveAndFlush để INSERT xảy ra ngay trong try/catch.
         */
        return chatSessionRepository.saveAndFlush(
                session
        );
    }

    private ChatSession createGuestSession(
            String guestId
    ) {
        LocalDateTime now =
                LocalDateTime.now();

        ChatSession session =
                ChatSession.builder()
                        .sessionId(
                                UUID.randomUUID()
                                        .toString()
                        )
                        .userId(null)
                        .guestId(guestId)
                        .status(
                                ChatSessionStatus.ACTIVE
                        )
                        .draftData("{}")
                        .createdAt(now)
                        .updatedAt(now)
                        .lastActivityAt(now)
                        .expiresAt(
                                now.plusHours(
                                        expirationHours
                                )
                        )
                        .build();

        /*
         * saveAndFlush để unique constraint được kiểm tra
         * ngay bên trong createGuestSessionSafely().
         */
        return chatSessionRepository.saveAndFlush(
                session
        );
    }

    private String normalizeGuestId(
            String guestId
    ) {
        if (guestId == null || guestId.isBlank()) {
            return UUID.randomUUID().toString();
        }

        return guestId.trim();
    }

    @Transactional
    public ChatSession getSessionBySessionId(
            String sessionId
    ) {
        ChatSession session =
                chatSessionRepository
                        .findBySessionId(sessionId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Không tìm thấy phiên chat"
                                )
                        );

        if (!session.isActive()) {
            throw new IllegalStateException(
                    "Phiên chat không còn hoạt động"
            );
        }

        if (session.isExpired()) {
            session.expire();

            chatSessionRepository.saveAndFlush(
                    session
            );

            throw new IllegalStateException(
                    "Phiên chat đã hết hạn"
            );
        }

        session.touch(expirationHours);

        return chatSessionRepository.saveAndFlush(
                session
        );
    }

    @Transactional
    public void closeSession(
            String sessionId,
            String reason
    ) {
        ChatSession session =
                chatSessionRepository
                        .findBySessionId(sessionId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Không tìm thấy phiên chat"
                                )
                        );

        if (!session.isActive()) {
            return;
        }

        session.close(reason);

        chatSessionRepository.saveAndFlush(
                session
        );
    }
}