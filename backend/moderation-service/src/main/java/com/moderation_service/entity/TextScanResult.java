package com.moderation_service.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "text_scan_results")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TextScanResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "result_id")
    private Long resultId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "log_id", nullable = false)
    private ModerationLog log;

    @Column(name = "is_safe")
    private Boolean isSafe = true;

    @Column(name = "toxicity_score", precision = 5, scale = 2)
    private BigDecimal toxicityScore = BigDecimal.ZERO;

    @Column(name = "spam_score", precision = 5, scale = 2)
    private BigDecimal spamScore = BigDecimal.ZERO;

    @Column(name = "hate_speech_score", precision = 5, scale = 2)
    private BigDecimal hateSpeechScore = BigDecimal.ZERO;

    @Column(name = "detected_language", length = 50)
    private String detectedLanguage;

    @Column(name = "reason", columnDefinition = "TEXT")
    private String reason;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;
}
