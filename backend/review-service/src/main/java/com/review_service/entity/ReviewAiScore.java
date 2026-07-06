package com.review_service.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.review_service.enums.AiDecision;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "review_ai_scores")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReviewAiScore {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "score_id")
    private Long scoreId;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "review_id", nullable = false, unique = true)
    private Review review;

    @Column(name = "toxicity_score", precision = 5, scale = 4)
    private BigDecimal toxicityScore = BigDecimal.ZERO;

    @Column(name = "spam_score", precision = 5, scale = 4)
    private BigDecimal spamScore = BigDecimal.ZERO;

    @Column(name = "hate_speech_score", precision = 5, scale = 4)
    private BigDecimal hateSpeechScore = BigDecimal.ZERO;

    @Column(name = "violence_score", precision = 5, scale = 4)
    private BigDecimal violenceScore = BigDecimal.ZERO;

    @Column(name = "adult_content_score", precision = 5, scale = 4)
    private BigDecimal adultContentScore = BigDecimal.ZERO;

    @Column(name = "gore_score", precision = 5, scale = 4)
    private BigDecimal goreScore = BigDecimal.ZERO;

    @Column(name = "confidence_score", precision = 5, scale = 4)
    private BigDecimal confidenceScore = BigDecimal.ZERO;

    @Column(name = "blood_score", precision = 5, scale = 4)
    private BigDecimal bloodScore = BigDecimal.ZERO;

    @Column(name = "dead_body_score", precision = 5, scale = 4)
    private BigDecimal deadBodyScore = BigDecimal.ZERO;

    @Column(name = "weapon_score", precision = 5, scale = 4)
    private BigDecimal weaponScore = BigDecimal.ZERO;

    @Column(name = "horror_score", precision = 5, scale = 4)
    private BigDecimal horrorScore = BigDecimal.ZERO;

    @Column(name = "is_safe")
    private Boolean isSafe = true;

    @Enumerated(EnumType.STRING)
    @Column(name = "ai_decision")
    private AiDecision aiDecision = AiDecision.SAFE;

    @Column(name = "moderation_log_id")
    private Long moderationLogId;

    @Column(name = "scanned_at")
    private LocalDateTime scannedAt;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;
}
