package com.chatbot_service.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "chat_sessions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ChatSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "session_id", nullable = false, unique = true, length = 100)
    private String sessionId;

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "is_authenticated", nullable = false)
    private boolean authenticated;

    @Column(name = "current_intent", length = 100)
    private String currentIntent;

    // Lưu dữ liệu đặt lịch đang dang dở (providerId, packageId,
    // latitude, longitude, paymentMethod...) dưới dạng JSON string.
    // Server merge dần qua từng bước thay vì tin hoàn toàn payload
    // do frontend tự cộng dồn gửi lại.
    @Column(name = "draft_data", columnDefinition = "JSON")
    private String draftData;

    @Column(name = "status", nullable = false, length = 30)
    private String status;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}